{{/*
Expand the name of the chart.
*/}}
{{- define "models-mcp-server.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
We truncate at 63 chars because some Kubernetes name fields are limited to this (by the DNS naming spec).
If release name contains chart name it will be used as a full name.
*/}}
{{- define "models-mcp-server.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{/*
Create chart name and version as used by the chart label.
*/}}
{{- define "models-mcp-server.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels
*/}}
{{- define "models-mcp-server.labels" -}}
helm.sh/chart: {{ include "models-mcp-server.chart" . }}
{{ include "models-mcp-server.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels
*/}}
{{- define "models-mcp-server.selectorLabels" -}}
app.kubernetes.io/name: {{ include "models-mcp-server.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{/*
API Server labels
*/}}
{{- define "models-mcp-server.apiServerLabels" -}}
{{ include "models-mcp-server.labels" . }}
app.kubernetes.io/component: api-server
{{- end }}

{{/*
API Server selector labels
*/}}
{{- define "models-mcp-server.apiServerSelectorLabels" -}}
{{ include "models-mcp-server.selectorLabels" . }}
app.kubernetes.io/component: api-server
{{- end }}

{{/*
WebSocket Server labels
*/}}
{{- define "models-mcp-server.websocketServerLabels" -}}
{{ include "models-mcp-server.labels" . }}
app.kubernetes.io/component: websocket-server
{{- end }}

{{/*
WebSocket Server selector labels
*/}}
{{- define "models-mcp-server.websocketServerSelectorLabels" -}}
{{ include "models-mcp-server.selectorLabels" . }}
app.kubernetes.io/component: websocket-server
{{- end }}

{{/*
Worker labels
*/}}
{{- define "models-mcp-server.workerLabels" -}}
{{ include "models-mcp-server.labels" . }}
app.kubernetes.io/component: worker
{{- end }}

{{/*
Worker selector labels
*/}}
{{- define "models-mcp-server.workerSelectorLabels" -}}
{{ include "models-mcp-server.selectorLabels" . }}
app.kubernetes.io/component: worker
{{- end }}

{{/*
Create the name of the service account to use
*/}}
{{- define "models-mcp-server.serviceAccountName" -}}
{{- if .Values.serviceAccount.create }}
{{- default (include "models-mcp-server.fullname" .) .Values.serviceAccount.name }}
{{- else }}
{{- default "default" .Values.serviceAccount.name }}
{{- end }}
{{- end }}

{{/*
Create the image name with registry and tag
*/}}
{{- define "models-mcp-server.image" -}}
{{- $registry := .Values.global.imageRegistry | default "" -}}
{{- $repository := .Values.image.repository -}}
{{- $tag := .Values.image.tag | default .Chart.AppVersion -}}
{{- if $registry -}}
{{- printf "%s/%s:%s" $registry $repository $tag -}}
{{- else -}}
{{- printf "%s:%s" $repository $tag -}}
{{- end -}}
{{- end }}

{{/*
Generate Redis URL
*/}}
{{- define "models-mcp-server.redisUrl" -}}
{{- if .Values.externalRedis.enabled -}}
{{- .Values.externalRedis.url -}}
{{- else if .Values.redis.enabled -}}
{{- printf "redis://%s-redis-master:6379" (include "models-mcp-server.fullname" .) -}}
{{- else -}}
{{- "redis://localhost:6379" -}}
{{- end -}}
{{- end }}

{{/*
Generate Qdrant URL
*/}}
{{- define "models-mcp-server.qdrantUrl" -}}
{{- if .Values.externalQdrant.enabled -}}
{{- .Values.externalQdrant.url -}}
{{- else if .Values.qdrant.enabled -}}
{{- printf "http://%s-qdrant:6333" (include "models-mcp-server.fullname" .) -}}
{{- else -}}
{{- "http://localhost:6333" -}}
{{- end -}}
{{- end }}

{{/*
Common environment variables
*/}}
{{- define "models-mcp-server.commonEnv" -}}
- name: SERVER_PORT
  value: {{ .Values.config.server.port | quote }}
- name: WEBSOCKET_PORT
  value: {{ .Values.config.server.websocketPort | quote }}
- name: METRICS_PORT
  value: {{ .Values.config.server.metricsPort | quote }}
- name: LOG_LEVEL
  value: {{ .Values.config.server.logLevel | quote }}
- name: LOG_FORMAT
  value: {{ .Values.config.server.logFormat | quote }}
- name: REDIS_URL
  value: {{ include "models-mcp-server.redisUrl" . | quote }}
- name: QDRANT_URL
  value: {{ include "models-mcp-server.qdrantUrl" . | quote }}
- name: GITHUB_MODELS_BASE_URL
  value: {{ .Values.config.github.modelsBaseURL | quote }}
- name: GITHUB_MODELS_API_VERSION
  value: {{ .Values.config.github.apiVersion | quote }}
- name: CACHE_TTL
  value: {{ .Values.config.cache.ttl | quote }}
- name: CACHE_MAX_SIZE
  value: {{ .Values.config.cache.maxSize | quote }}
- name: WEBSOCKET_MAX_CONNECTIONS
  value: {{ .Values.config.websocket.maxConnections | quote }}
- name: WEBSOCKET_READ_BUFFER_SIZE
  value: {{ .Values.config.websocket.readBufferSize | quote }}
- name: WEBSOCKET_WRITE_BUFFER_SIZE
  value: {{ .Values.config.websocket.writeBufferSize | quote }}
- name: WEBSOCKET_HEARTBEAT_INTERVAL
  value: {{ .Values.config.websocket.heartbeatInterval | quote }}
- name: PIPELINE_WORKER_POOL_SIZE
  value: {{ .Values.config.pipeline.workerPoolSize | quote }}
- name: PIPELINE_MAX_CONCURRENT_JOBS
  value: {{ .Values.config.pipeline.maxConcurrentJobs | quote }}
- name: PIPELINE_JOB_TIMEOUT
  value: {{ .Values.config.pipeline.jobTimeout | quote }}
- name: JWT_EXPIRY
  value: {{ .Values.config.security.jwtExpiry | quote }}
- name: RATE_LIMIT_PER_MINUTE
  value: {{ .Values.config.security.rateLimitPerMinute | quote }}
- name: RATE_LIMIT_BURST
  value: {{ .Values.config.security.rateLimitBurst | quote }}
- name: METRICS_ENABLED
  value: {{ .Values.config.observability.metricsEnabled | quote }}
- name: TRACING_ENABLED
  value: {{ .Values.config.observability.tracingEnabled | quote }}
- name: TRACING_SAMPLE_RATE
  value: {{ .Values.config.observability.tracingSampleRate | quote }}
- name: HEALTH_CHECK_INTERVAL
  value: {{ .Values.config.observability.healthCheckInterval | quote }}
{{- if .Values.development.enabled }}
- name: DEBUG_MODE
  value: {{ .Values.development.debug | quote }}
- name: MOCK_EXTERNAL_APIS
  value: {{ .Values.development.mockExternalApis | quote }}
- name: LOCAL_STORAGE_PATH
  value: {{ .Values.development.localStoragePath | quote }}
{{- end }}
{{- end }}

{{/*
Secret environment variables
*/}}
{{- define "models-mcp-server.secretEnv" -}}
- name: GITHUB_TOKEN
  valueFrom:
    secretKeyRef:
      name: {{ include "models-mcp-server.fullname" . }}-secrets
      key: github-token
- name: JWT_SECRET
  valueFrom:
    secretKeyRef:
      name: {{ include "models-mcp-server.fullname" . }}-secrets
      key: jwt-secret
{{- if .Values.redis.enabled }}
{{- if .Values.redis.auth.enabled }}
- name: REDIS_PASSWORD
  valueFrom:
    secretKeyRef:
      name: {{ include "models-mcp-server.fullname" . }}-secrets
      key: redis-password
{{- end }}
{{- else if .Values.externalRedis.enabled }}
- name: REDIS_PASSWORD
  valueFrom:
    secretKeyRef:
      name: {{ include "models-mcp-server.fullname" . }}-secrets
      key: redis-password
{{- end }}
{{- if .Values.qdrant.enabled }}
{{- if .Values.secrets.qdrant.apiKey }}
- name: QDRANT_API_KEY
  valueFrom:
    secretKeyRef:
      name: {{ include "models-mcp-server.fullname" . }}-secrets
      key: qdrant-api-key
{{- end }}
{{- else if .Values.externalQdrant.enabled }}
- name: QDRANT_API_KEY
  valueFrom:
    secretKeyRef:
      name: {{ include "models-mcp-server.fullname" . }}-secrets
      key: qdrant-api-key
{{- end }}
{{- end }}

{{/*
Generate security context
*/}}
{{- define "models-mcp-server.securityContext" -}}
{{- toYaml .Values.securityContext }}
{{- end }}

{{/*
Generate pod security context
*/}}
{{- define "models-mcp-server.podSecurityContext" -}}
{{- toYaml .Values.podSecurityContext }}
{{- end }}

{{/*
Generate resource requirements
*/}}
{{- define "models-mcp-server.apiServerResources" -}}
{{- toYaml .Values.resources.apiServer }}
{{- end }}

{{- define "models-mcp-server.websocketServerResources" -}}
{{- toYaml .Values.resources.websocketServer }}
{{- end }}

{{- define "models-mcp-server.workerResources" -}}
{{- toYaml .Values.resources.worker }}
{{- end }}

{{/*
Generate image pull secrets
*/}}
{{- define "models-mcp-server.imagePullSecrets" -}}
{{- $secrets := .Values.imagePullSecrets | default .Values.global.imagePullSecrets -}}
{{- if $secrets }}
imagePullSecrets:
{{- range $secrets }}
  - name: {{ . }}
{{- end }}
{{- end }}
{{- end }}
