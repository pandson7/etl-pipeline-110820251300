const express = require('express');
const cors = require('cors');
const AWS = require('aws-sdk');
const { v4: uuidv4 } = require('uuid');
const multer = require('multer');

const app = express();
const port = 8000;

// Configure AWS SDK
AWS.config.update({ region: 'us-east-1' });

const s3 = new AWS.S3();
const dynamodb = new AWS.DynamoDB.DocumentClient();
const glue = new AWS.Glue();

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Configure multer for file uploads
const upload = multer({ storage: multer.memoryStorage() });

// Constants
const DATA_BUCKET = 'etl-pipeline-data-110820251300';
const FILES_TABLE = 'etl-files-110820251300';
const JOBS_TABLE = 'etl-jobs-110820251300';
const GLUE_JOB_NAME = 'etl-parquet-to-json-110820251300';

// Routes
app.post('/api/files/upload', upload.single('file'), async (req, res) => {
  try {
    let fileContent, fileName;
    
    if (req.file) {
      // File uploaded via multipart form
      fileContent = req.file.buffer;
      fileName = req.file.originalname;
    } else if (req.body.fileContent && req.body.fileName) {
      // File uploaded as base64 JSON
      fileContent = Buffer.from(req.body.fileContent, 'base64');
      fileName = req.body.fileName;
    } else {
      return res.status(400).json({ error: 'No file provided' });
    }

    const fileId = uuidv4();
    const s3Key = `raw-files/${fileId}/${fileName}`;
    
    // Upload to S3
    await s3.putObject({
      Bucket: DATA_BUCKET,
      Key: s3Key,
      Body: fileContent,
      ContentType: 'application/octet-stream'
    }).promise();

    // Store metadata in DynamoDB
    await dynamodb.put({
      TableName: FILES_TABLE,
      Item: {
        fileId,
        fileName,
        fileSize: fileContent.length,
        uploadTimestamp: new Date().toISOString(),
        s3Key,
        status: 'UPLOADED'
      }
    }).promise();

    res.json({ fileId, fileName, status: 'UPLOADED' });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/jobs/start', async (req, res) => {
  try {
    const { fileId } = req.body;
    const jobId = uuidv4();
    
    // Get file info
    const fileResult = await dynamodb.get({
      TableName: FILES_TABLE,
      Key: { fileId }
    }).promise();
    
    if (!fileResult.Item) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    // Start Glue job
    const jobRunResult = await glue.startJobRun({
      JobName: GLUE_JOB_NAME,
      Arguments: {
        '--input-path': `s3://${DATA_BUCKET}/${fileResult.Item.s3Key}`,
        '--output-path': `s3://${DATA_BUCKET}/processed-files/${fileId}/`,
        '--job-id': jobId
      }
    }).promise();

    // Store job metadata
    await dynamodb.put({
      TableName: JOBS_TABLE,
      Item: {
        jobId,
        fileId,
        jobName: GLUE_JOB_NAME,
        glueJobRunId: jobRunResult.JobRunId,
        status: 'RUNNING',
        startTime: new Date().toISOString(),
        outputS3Key: `processed-files/${fileId}/transformed.json`
      }
    }).promise();

    // Update file status
    await dynamodb.update({
      TableName: FILES_TABLE,
      Key: { fileId },
      UpdateExpression: 'SET #status = :status',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':status': 'PROCESSING' }
    }).promise();

    res.json({ jobId, status: 'RUNNING' });
  } catch (error) {
    console.error('Job start error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/files', async (req, res) => {
  try {
    const filesResult = await dynamodb.scan({
      TableName: FILES_TABLE
    }).promise();

    const files = await Promise.all(filesResult.Items.map(async (file) => {
      const jobsResult = await dynamodb.scan({
        TableName: JOBS_TABLE,
        FilterExpression: 'fileId = :fileId',
        ExpressionAttributeValues: { ':fileId': file.fileId }
      }).promise();

      return {
        ...file,
        jobs: jobsResult.Items || []
      };
    }));

    res.json(files);
  } catch (error) {
    console.error('Files list error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/jobs/:jobId/status', async (req, res) => {
  try {
    const { jobId } = req.params;
    
    const jobResult = await dynamodb.get({
      TableName: JOBS_TABLE,
      Key: { jobId }
    }).promise();
    
    if (!jobResult.Item) {
      return res.status(404).json({ error: 'Job not found' });
    }
    
    const glueJobRun = await glue.getJobRun({
      JobName: jobResult.Item.jobName,
      RunId: jobResult.Item.glueJobRunId
    }).promise();
    
    const status = glueJobRun.JobRun.JobRunState;
    
    // Update status if changed
    if (status !== jobResult.Item.status) {
      await dynamodb.update({
        TableName: JOBS_TABLE,
        Key: { jobId },
        UpdateExpression: 'SET #status = :status, endTime = :endTime',
        ExpressionAttributeNames: { '#status': 'status' },
        ExpressionAttributeValues: { 
          ':status': status,
          ':endTime': new Date().toISOString()
        }
      }).promise();
      
      if (status === 'SUCCEEDED') {
        await dynamodb.update({
          TableName: FILES_TABLE,
          Key: { fileId: jobResult.Item.fileId },
          UpdateExpression: 'SET #status = :status',
          ExpressionAttributeNames: { '#status': 'status' },
          ExpressionAttributeValues: { ':status': 'COMPLETED' }
        }).promise();
      } else if (status === 'FAILED') {
        await dynamodb.update({
          TableName: FILES_TABLE,
          Key: { fileId: jobResult.Item.fileId },
          UpdateExpression: 'SET #status = :status',
          ExpressionAttributeNames: { '#status': 'status' },
          ExpressionAttributeValues: { ':status': 'FAILED' }
        }).promise();
      }
    }
    
    res.json({ jobId, status, glueJobRun: glueJobRun.JobRun });
  } catch (error) {
    console.error('Job status error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/files/:fileId/download', async (req, res) => {
  try {
    const { fileId } = req.params;
    
    const fileResult = await dynamodb.get({
      TableName: FILES_TABLE,
      Key: { fileId }
    }).promise();
    
    if (!fileResult.Item || fileResult.Item.status !== 'COMPLETED') {
      return res.status(400).json({ error: 'File not ready for download' });
    }
    
    // List all JSON files in the processed directory
    const s3Prefix = `processed-files/${fileId}/`;
    const listResult = await s3.listObjectsV2({
      Bucket: DATA_BUCKET,
      Prefix: s3Prefix
    }).promise();
    
    if (!listResult.Contents || listResult.Contents.length === 0) {
      return res.status(404).json({ error: 'No processed files found' });
    }
    
    // Get the first JSON file for download
    const firstFile = listResult.Contents[0];
    const signedUrl = s3.getSignedUrl('getObject', {
      Bucket: DATA_BUCKET,
      Key: firstFile.Key,
      Expires: 3600
    });
    
    res.json({ 
      downloadUrl: signedUrl,
      fileName: `${fileResult.Item.fileName.replace('.parquet', '')}_part_0.json`,
      totalFiles: listResult.Contents.length
    });
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`ETL Pipeline API server running at http://localhost:${port}`);
});
