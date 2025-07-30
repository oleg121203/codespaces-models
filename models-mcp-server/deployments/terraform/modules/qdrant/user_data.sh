#!/bin/bash

# Update system
apt-get update
apt-get upgrade -y

# Install required packages
apt-get install -y docker.io awscli jq

# Start and enable Docker
systemctl start docker
systemctl enable docker

# Create qdrant user
useradd -r -s /bin/false qdrant

# Format and mount data disk
mkfs.ext4 /dev/nvme1n1
mkdir -p /opt/qdrant/storage
mount /dev/nvme1n1 /opt/qdrant/storage
echo '/dev/nvme1n1 /opt/qdrant/storage ext4 defaults 0 2' >> /etc/fstab

# Set permissions
chown -R qdrant:qdrant /opt/qdrant

# Create Qdrant configuration
cat > /opt/qdrant/config.yaml << EOF
storage:
  # Number of threads for async I/O operations
  async_scorer: true
  # Max number of threads for background operations
  max_indexing_threads: 4
  # Write-ahead log configuration
  wal:
    wal_capacity_mb: 32
    wal_segments_ahead: 0

service:
  # HTTP server configuration
  http_port: 6333
  grpc_port: 6334
  # Enable CORS for web clients
  enable_cors: true
  # Max request size in MB
  max_request_size_mb: 32

cluster:
  # Enable distributed mode
  enabled: true
  # Configure P2P settings
  p2p:
    port: 6335

log_level: INFO
EOF

# Create Docker Compose file
cat > /opt/qdrant/docker-compose.yml << EOF
version: '3.8'
services:
  qdrant:
    image: qdrant/qdrant:v1.7.4
    restart: unless-stopped
    container_name: qdrant
    ports:
      - "6333:6333"
      - "6334:6334"
      - "6335:6335"
    volumes:
      - ./storage:/qdrant/storage:Z
      - ./config.yaml:/qdrant/config/production.yaml:Z
    environment:
      QDRANT__SERVICE__HTTP_PORT: 6333
      QDRANT__SERVICE__GRPC_PORT: 6334
    command: ["./qdrant", "--config-path", "/qdrant/config/production.yaml"]
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:6333/metrics"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
EOF

# Change to qdrant directory and start
cd /opt/qdrant
docker-compose up -d

# Create backup script
cat > /opt/qdrant/backup.sh << 'EOF'
#!/bin/bash
BACKUP_BUCKET="${backup_bucket}"
CLUSTER_NAME="${cluster_name}"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/tmp/qdrant_backup_$DATE"

# Create backup
mkdir -p $BACKUP_DIR
curl -X POST "http://localhost:6333/collections" -H "Content-Type: application/json" -d '{"create_snapshot": true}' > $BACKUP_DIR/snapshot.json

# Copy storage data
cp -r /opt/qdrant/storage $BACKUP_DIR/

# Compress backup
tar -czf /tmp/qdrant_backup_$DATE.tar.gz -C /tmp qdrant_backup_$DATE

# Upload to S3
aws s3 cp /tmp/qdrant_backup_$DATE.tar.gz s3://$BACKUP_BUCKET/qdrant/$CLUSTER_NAME/

# Cleanup
rm -rf $BACKUP_DIR /tmp/qdrant_backup_$DATE.tar.gz

# Keep only last 7 days of backups
aws s3 ls s3://$BACKUP_BUCKET/qdrant/$CLUSTER_NAME/ | while read -r line; do
  file_date=$(echo $line | awk '{print $1" "$2}')
  file_name=$(echo $line | awk '{print $4}')
  if [[ $(date -d "$file_date" +%s) -lt $(date -d "7 days ago" +%s) ]]; then
    aws s3 rm s3://$BACKUP_BUCKET/qdrant/$CLUSTER_NAME/$file_name
  fi
done
EOF

chmod +x /opt/qdrant/backup.sh

# Setup cron for daily backups
echo "0 2 * * * root /opt/qdrant/backup.sh" >> /etc/crontab

# Create log rotation
cat > /etc/logrotate.d/qdrant << EOF
/opt/qdrant/logs/*.log {
    daily
    missingok
    rotate 7
    compress
    delaycompress
    notifempty
    create 644 qdrant qdrant
    postrotate
        docker-compose -f /opt/qdrant/docker-compose.yml restart qdrant
    endscript
}
EOF

# Install CloudWatch agent
wget https://s3.amazonaws.com/amazoncloudwatch-agent/ubuntu/amd64/latest/amazon-cloudwatch-agent.deb
dpkg -i amazon-cloudwatch-agent.deb

# Configure CloudWatch agent
cat > /opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.json << EOF
{
    "metrics": {
        "namespace": "Qdrant/${cluster_name}",
        "metrics_collected": {
            "cpu": {
                "measurement": ["cpu_usage_idle", "cpu_usage_iowait"],
                "metrics_collection_interval": 60
            },
            "disk": {
                "measurement": ["used_percent"],
                "metrics_collection_interval": 60,
                "resources": ["*"]
            },
            "mem": {
                "measurement": ["mem_used_percent"],
                "metrics_collection_interval": 60
            }
        }
    },
    "logs": {
        "logs_collected": {
            "files": {
                "collect_list": [
                    {
                        "file_path": "/opt/qdrant/logs/*.log",
                        "log_group_name": "/aws/qdrant/${cluster_name}",
                        "log_stream_name": "{instance_id}"
                    }
                ]
            }
        }
    }
}
EOF

# Start CloudWatch agent
/opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl -a fetch-config -m ec2 -c file:/opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.json -s

echo "Qdrant installation completed successfully"
