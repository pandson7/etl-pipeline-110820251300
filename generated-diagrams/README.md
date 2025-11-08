# ETL Pipeline Architecture Diagrams

This directory contains AWS architecture diagrams for the ETL pipeline system that processes Parquet files and converts them to JSON format.

## Generated Diagrams

### 1. Main Architecture Diagram
**File:** `etl-pipeline-architecture.png`

This diagram shows the complete system architecture including:
- User interaction with React frontend
- Node.js backend API endpoints
- AWS Glue ETL processing
- S3 storage for raw and processed files
- DynamoDB for metadata and job tracking
- IAM security controls

**Key Components:**
- React App (File Upload UI)
- Node.js API (REST Endpoints)
- S3 Raw Files (Parquet storage)
- S3 Processed Files (JSON output)
- AWS Glue ETL (Parquet → JSON transformation)
- DynamoDB Files (Metadata storage)
- DynamoDB Jobs (Status tracking)
- IAM Roles & Policies (Security)

### 2. Data Flow Diagram
**File:** `etl-pipeline-dataflow.png`

This diagram illustrates the step-by-step data flow process:
1. **File Upload Process** - User uploads Parquet file through React frontend
2. **ETL Job Trigger** - API triggers AWS Glue job and creates job record
3. **Data Processing** - Glue reads Parquet, transforms to JSON, updates status
4. **Result Download** - User downloads processed JSON file

### 3. Security Architecture Diagram
**File:** `etl-pipeline-security.png`

This diagram focuses on security aspects:
- IAM roles and policies for Glue and API services
- S3 server-side encryption
- DynamoDB encryption at rest
- VPC endpoints for secure communication
- Proper permission boundaries between services

## Architecture Highlights

### Storage Strategy
- **Raw Files**: Stored in S3 with structure `raw-files/{fileId}/original.parquet`
- **Processed Files**: Stored in S3 with structure `processed-files/{fileId}/transformed.json`
- **Metadata**: DynamoDB tables for file tracking and job status

### Processing Pipeline
- AWS Glue handles the ETL transformation from Parquet to JSON
- Configurable worker types (G.1X) and worker count (2)
- 30-minute job timeout with error handling and retry logic

### Security Controls
- IAM roles with least-privilege access
- Server-side encryption for all data at rest
- Secure API endpoints with proper authentication
- VPC endpoints for private AWS service communication

### Scalability Features
- Auto-scaling Glue jobs based on file size
- DynamoDB provisioned capacity for expected load
- S3 automatic scaling for storage requirements

## API Endpoints

The system provides the following REST endpoints:
- `POST /api/files/upload` - Upload Parquet files
- `POST /api/jobs/start` - Trigger ETL processing
- `GET /api/files` - List all files and their status
- `GET /api/jobs/:jobId/status` - Check job processing status
- `GET /api/files/:fileId/download` - Download processed JSON files

## Monitoring and Observability

- CloudWatch logs for Glue job execution
- API response time monitoring
- Error rate tracking and alerting
- Job status updates in real-time through DynamoDB

These diagrams provide a comprehensive view of the ETL pipeline architecture, data flow, and security implementation for the Parquet to JSON conversion system.
