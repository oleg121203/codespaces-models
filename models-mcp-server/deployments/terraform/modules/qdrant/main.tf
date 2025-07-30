# Qdrant Module for Models MCP Server
# Creates EC2 instances for Qdrant vector database with EBS storage

terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

# Data sources
data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-amd64-server-*"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}

# Security Group for Qdrant
resource "aws_security_group" "qdrant" {
  name        = "${var.cluster_name}-qdrant-sg"
  description = "Security group for Qdrant instances"
  vpc_id      = var.vpc_id

  # HTTP API port
  ingress {
    from_port       = 6333
    to_port         = 6333
    protocol        = "tcp"
    security_groups = var.security_group_ids
  }

  # gRPC port
  ingress {
    from_port       = 6334
    to_port         = 6334
    protocol        = "tcp"
    security_groups = var.security_group_ids
  }

  # SSH access (for management)
  ingress {
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["10.0.0.0/8"]
  }

  # Inter-node communication (for clustering)
  ingress {
    from_port = 6335
    to_port   = 6335
    protocol  = "tcp"
    self      = true
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(var.tags, {
    Name = "${var.cluster_name}-qdrant-sg"
  })
}

# IAM Role for Qdrant instances
resource "aws_iam_role" "qdrant" {
  name = "${var.cluster_name}-qdrant-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "ec2.amazonaws.com"
        }
      }
    ]
  })

  tags = var.tags
}

resource "aws_iam_role_policy" "qdrant" {
  name = "${var.cluster_name}-qdrant-policy"
  role = aws_iam_role.qdrant.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "cloudwatch:PutMetricData",
          "ec2:DescribeVolumes",
          "ec2:DescribeTags",
          "logs:PutLogEvents",
          "logs:CreateLogGroup",
          "logs:CreateLogStream"
        ]
        Resource = "*"
      },
      {
        Effect = "Allow"
        Action = [
          "s3:GetObject",
          "s3:PutObject",
          "s3:DeleteObject"
        ]
        Resource = "${aws_s3_bucket.backups.arn}/*"
      }
    ]
  })
}

resource "aws_iam_instance_profile" "qdrant" {
  name = "${var.cluster_name}-qdrant-profile"
  role = aws_iam_role.qdrant.name

  tags = var.tags
}

# S3 Bucket for Qdrant backups
resource "aws_s3_bucket" "backups" {
  bucket = "${var.cluster_name}-qdrant-backups"

  tags = merge(var.tags, {
    Name = "${var.cluster_name}-qdrant-backups"
  })
}

resource "aws_s3_bucket_versioning" "backups" {
  bucket = aws_s3_bucket.backups.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "backups" {
  bucket = aws_s3_bucket.backups.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

# User data script for Qdrant installation
locals {
  user_data = base64encode(templatefile("${path.module}/user_data.sh", {
    cluster_name = var.cluster_name
    storage_size = var.storage_size
    backup_bucket = aws_s3_bucket.backups.bucket
    instance_count = var.instance_count
  }))
}

# Launch Template for Qdrant
resource "aws_launch_template" "qdrant" {
  name_prefix   = "${var.cluster_name}-qdrant-"
  image_id      = data.aws_ami.ubuntu.id
  instance_type = var.instance_type
  
  vpc_security_group_ids = [aws_security_group.qdrant.id]
  
  iam_instance_profile {
    name = aws_iam_instance_profile.qdrant.name
  }

  user_data = local.user_data

  block_device_mappings {
    device_name = "/dev/sda1"
    ebs {
      volume_size = 20
      volume_type = "gp3"
      encrypted   = true
    }
  }

  block_device_mappings {
    device_name = "/dev/sdf"
    ebs {
      volume_size = var.storage_size
      volume_type = "gp3"
      encrypted   = true
      iops        = 3000
    }
  }

  tag_specifications {
    resource_type = "instance"
    tags = merge(var.tags, {
      Name = "${var.cluster_name}-qdrant"
    })
  }

  tags = var.tags
}

# Auto Scaling Group for Qdrant
resource "aws_autoscaling_group" "qdrant" {
  name                = "${var.cluster_name}-qdrant-asg"
  vpc_zone_identifier = var.subnet_ids
  min_size            = var.instance_count
  max_size            = var.instance_count
  desired_capacity    = var.instance_count

  launch_template {
    id      = aws_launch_template.qdrant.id
    version = "$Latest"
  }

  health_check_type         = "EC2"
  health_check_grace_period = 300

  tag {
    key                 = "Name"
    value               = "${var.cluster_name}-qdrant-asg"
    propagate_at_launch = false
  }

  dynamic "tag" {
    for_each = var.tags
    content {
      key                 = tag.key
      value               = tag.value
      propagate_at_launch = true
    }
  }
}

# Application Load Balancer for Qdrant
resource "aws_lb" "qdrant" {
  name               = "${var.cluster_name}-qdrant-alb"
  internal           = true
  load_balancer_type = "application"
  security_groups    = [aws_security_group.qdrant.id]
  subnets            = var.subnet_ids

  tags = merge(var.tags, {
    Name = "${var.cluster_name}-qdrant-alb"
  })
}

resource "aws_lb_target_group" "qdrant_http" {
  name     = "${var.cluster_name}-qdrant-http"
  port     = 6333
  protocol = "HTTP"
  vpc_id   = var.vpc_id

  health_check {
    enabled             = true
    healthy_threshold   = 2
    unhealthy_threshold = 2
    timeout             = 5
    interval            = 30
    path                = "/metrics"
    matcher             = "200"
  }

  tags = var.tags
}

resource "aws_lb_target_group" "qdrant_grpc" {
  name     = "${var.cluster_name}-qdrant-grpc"
  port     = 6334
  protocol = "HTTP"
  vpc_id   = var.vpc_id

  health_check {
    enabled             = true
    healthy_threshold   = 2
    unhealthy_threshold = 2
    timeout             = 5
    interval            = 30
    port                = "6333"
    path                = "/metrics"
    matcher             = "200"
  }

  tags = var.tags
}

resource "aws_lb_listener" "qdrant_http" {
  load_balancer_arn = aws_lb.qdrant.arn
  port              = "6333"
  protocol          = "HTTP"

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.qdrant_http.arn
  }
}

resource "aws_lb_listener" "qdrant_grpc" {
  load_balancer_arn = aws_lb.qdrant.arn
  port              = "6334"
  protocol          = "HTTP"

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.qdrant_grpc.arn
  }
}

# Auto Scaling Group Attachment
resource "aws_autoscaling_attachment" "qdrant_http" {
  autoscaling_group_name = aws_autoscaling_group.qdrant.id
  lb_target_group_arn    = aws_lb_target_group.qdrant_http.arn
}

resource "aws_autoscaling_attachment" "qdrant_grpc" {
  autoscaling_group_name = aws_autoscaling_group.qdrant.id
  lb_target_group_arn    = aws_lb_target_group.qdrant_grpc.arn
}
