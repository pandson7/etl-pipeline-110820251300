# Technical Design Document

## Architecture Overview

The ETL pipeline system consists of a React frontend, Node.js backend API, AWS Glue for data processing, S3 for file storage, and DynamoDB for metadata management.

## System Components

### Frontend (React)
- File upload interface
- Job status dashboard
- Result viewing and download functionality
- Real-time status updates
- Hosted locally for development

### Backend API (Node.js)
- RESTful API endpoints for file operations
- AWS service integration
- Metadata management
- Job orchestration

### AWS Services
- **S3**: Raw parquet file storage and processed JSON file storage
- **AWS Glue**: ETL job execution and data transformation
- **DynamoDB**: Metadata storage for files and jobs
- **IAM**: Service permissions and access control

## Data Flow Architecture

```
User Upload → Frontend → Backend API → S3 (Raw Files)
                    ↓
Backend API → AWS Glue Job → S3 (Processed Files)
                    ↓
DynamoDB ← Metadata Updates ← Job Status
                    ↓
Frontend ← API Response ← Backend API
```

## Database Design

### DynamoDB Tables

#### Files Table
- **Partition Key**: fileId (String)
- **Attributes**:
  - fileName (String)
  - fileSize (Number)
  - uploadTimestamp (String)
  - s3Key (String)
  - status (String) - UPLOADED, PROCESSING, COMPLETED, FAILED

#### Jobs Table
- **Partition Key**: jobId (String)
- **Attributes**:
  - fileId (String)
  - jobName (String)
  - status (String) - RUNNING, SUCCEEDED, FAILED
  - startTime (String)
  - endTime (String)
  - outputS3Key (String)
  - errorMessage (String)

## API Design

### Endpoints

#### POST /api/files/upload
- Upload parquet file to S3
- Store metadata in DynamoDB
- Return file ID and upload confirmation

#### POST /api/jobs/start
- Trigger AWS Glue ETL job
- Create job record in DynamoDB
- Return job ID and status

#### GET /api/files
- Retrieve all files with their current status
- Include job information if available

#### GET /api/jobs/:jobId/status
- Get current job status from AWS Glue
- Update DynamoDB with latest status

#### GET /api/files/:fileId/download
- Generate presigned URL for processed JSON file
- Validate file availability before download

## AWS Glue Job Design

### Job Configuration
- **Runtime**: Python 3.9
- **Worker Type**: G.1X
- **Number of Workers**: 2
- **Job Timeout**: 30 minutes

### Transformation Logic
1. Read parquet file from S3 input location
2. Convert DataFrame to JSON format
3. Preserve all original columns and data types
4. Write JSON file to S3 output location
5. Update job status in DynamoDB

### Error Handling
- Catch and log transformation errors
- Update job status to FAILED with error details
- Implement retry logic for transient failures

## Security Considerations

### IAM Roles and Policies
- **Glue Service Role**: Access to S3 buckets and DynamoDB tables
- **Backend Lambda Role**: Execute Glue jobs and access DynamoDB
- **S3 Bucket Policies**: Restrict access to application resources

### Data Protection
- Server-side encryption for S3 objects
- DynamoDB encryption at rest
- Secure file upload validation

## Infrastructure as Code

### CDK Stack Components
- S3 buckets for raw and processed files
- DynamoDB tables with appropriate indexes
- AWS Glue job and crawler configuration
- IAM roles and policies
- API Gateway and Lambda functions (if using serverless)

## Deployment Architecture

### Local Development
- React frontend running on localhost:3000
- Node.js backend API on localhost:8000
- AWS services accessed via SDK with local credentials

### File Storage Structure
```
s3://etl-pipeline-bucket/
├── raw-files/
│   └── {fileId}/original.parquet
└── processed-files/
    └── {fileId}/transformed.json
```

## Performance Considerations

### Scalability
- Glue jobs can be scaled based on file size
- DynamoDB provisioned capacity based on expected load
- S3 handles large file storage automatically

### Monitoring
- CloudWatch logs for Glue job execution
- API response time monitoring
- Error rate tracking and alerting

## Integration Points

### Frontend to Backend
- HTTP REST API calls
- File upload via multipart form data
- WebSocket or polling for real-time updates

### Backend to AWS Services
- AWS SDK for service integration
- Proper error handling and retry logic
- Asynchronous job processing
