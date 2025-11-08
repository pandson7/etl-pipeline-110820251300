import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as glue from 'aws-cdk-lib/aws-glue';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import { Construct } from 'constructs';

export class EtlPipelineStack110820251300 extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const suffix = '110820251300';

    // S3 Buckets
    const dataBucket = new s3.Bucket(this, `EtlDataBucket${suffix}`, {
      bucketName: `etl-pipeline-data-${suffix}`,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      cors: [{
        allowedHeaders: ['*'],
        allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.PUT, s3.HttpMethods.POST, s3.HttpMethods.DELETE, s3.HttpMethods.HEAD],
        allowedOrigins: ['*'],
        exposedHeaders: ['ETag'],
        maxAge: 3000
      }]
    });

    // DynamoDB Tables
    const filesTable = new dynamodb.Table(this, `FilesTable${suffix}`, {
      tableName: `etl-files-${suffix}`,
      partitionKey: { name: 'fileId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY
    });

    filesTable.autoScaleReadCapacity({
      minCapacity: 1,
      maxCapacity: 10
    });

    filesTable.autoScaleWriteCapacity({
      minCapacity: 1,
      maxCapacity: 10
    });

    const jobsTable = new dynamodb.Table(this, `JobsTable${suffix}`, {
      tableName: `etl-jobs-${suffix}`,
      partitionKey: { name: 'jobId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY
    });

    jobsTable.autoScaleReadCapacity({
      minCapacity: 1,
      maxCapacity: 10
    });

    jobsTable.autoScaleWriteCapacity({
      minCapacity: 1,
      maxCapacity: 10
    });

    // Upload Glue script to S3
    const glueScriptBucket = new s3.Bucket(this, `GlueScriptBucket${suffix}`, {
      bucketName: `etl-glue-scripts-${suffix}`,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true
    });

    // Glue Service Role
    const glueRole = new iam.Role(this, `GlueServiceRole${suffix}`, {
      assumedBy: new iam.ServicePrincipal('glue.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSGlueServiceRole')
      ],
      inlinePolicies: {
        S3Access: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['s3:GetObject', 's3:PutObject', 's3:DeleteObject'],
              resources: [`${dataBucket.bucketArn}/*`, `${glueScriptBucket.bucketArn}/*`]
            }),
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['s3:ListBucket'],
              resources: [dataBucket.bucketArn, glueScriptBucket.bucketArn]
            })
          ]
        }),
        DynamoDBAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['dynamodb:UpdateItem', 'dynamodb:PutItem'],
              resources: [jobsTable.tableArn]
            })
          ]
        })
      }
    });

    // Lambda Role
    const lambdaRole = new iam.Role(this, `LambdaRole${suffix}`, {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole')
      ],
      inlinePolicies: {
        S3Access: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['s3:GetObject', 's3:PutObject', 's3:DeleteObject', 's3:GetObjectVersion'],
              resources: [`${dataBucket.bucketArn}/*`]
            }),
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['s3:ListBucket'],
              resources: [dataBucket.bucketArn]
            })
          ]
        }),
        DynamoDBAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['dynamodb:PutItem', 'dynamodb:GetItem', 'dynamodb:UpdateItem', 'dynamodb:Scan', 'dynamodb:Query'],
              resources: [filesTable.tableArn, jobsTable.tableArn]
            })
          ]
        }),
        GlueAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['glue:StartJobRun', 'glue:GetJobRun', 'glue:GetJob'],
              resources: ['*']
            })
          ]
        })
      }
    });

    // Lambda Functions
    const apiLambda = new lambda.Function(this, `ApiLambda${suffix}`, {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
const AWS = require('aws-sdk');
const { v4: uuidv4 } = require('uuid');

// Configure AWS SDK
AWS.config.update({ region: process.env.AWS_REGION });

const s3 = new AWS.S3();
const dynamodb = new AWS.DynamoDB.DocumentClient();
const glue = new AWS.Glue();

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Methods': '*'
};

exports.handler = async (event) => {
  console.log('Event:', JSON.stringify(event, null, 2));
  
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: corsHeaders, body: '' };
  }

  try {
    const path = event.path;
    const method = event.httpMethod;

    if (method === 'POST' && path === '/api/files/upload') {
      return await handleFileUpload(event);
    } else if (method === 'POST' && path === '/api/jobs/start') {
      return await handleJobStart(event);
    } else if (method === 'GET' && path === '/api/files') {
      return await handleFilesList(event);
    } else if (method === 'GET' && path.startsWith('/api/files/') && path.endsWith('/download')) {
      return await handleFileDownload(event);
    } else if (method === 'GET' && path.startsWith('/api/jobs/') && path.includes('/status')) {
      return await handleJobStatus(event);
    }

    return {
      statusCode: 404,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Not found', path, method })
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: error.message, stack: error.stack })
    };
  }
};

async function handleFileUpload(event) {
  const body = JSON.parse(event.body);
  const fileId = uuidv4();
  const fileName = body.fileName;
  const fileContent = Buffer.from(body.fileContent, 'base64');
  
  const s3Key = \`raw-files/\${fileId}/\${fileName}\`;
  
  await s3.putObject({
    Bucket: process.env.DATA_BUCKET,
    Key: s3Key,
    Body: fileContent,
    ContentType: 'application/octet-stream'
  }).promise();

  await dynamodb.put({
    TableName: process.env.FILES_TABLE,
    Item: {
      fileId,
      fileName,
      fileSize: fileContent.length,
      uploadTimestamp: new Date().toISOString(),
      s3Key,
      status: 'UPLOADED'
    }
  }).promise();

  return {
    statusCode: 200,
    headers: corsHeaders,
    body: JSON.stringify({ fileId, fileName, status: 'UPLOADED' })
  };
}

async function handleJobStart(event) {
  const body = JSON.parse(event.body);
  const { fileId } = body;
  const jobId = uuidv4();
  
  const fileResult = await dynamodb.get({
    TableName: process.env.FILES_TABLE,
    Key: { fileId }
  }).promise();
  
  if (!fileResult.Item) {
    throw new Error('File not found');
  }
  
  const jobRunResult = await glue.startJobRun({
    JobName: 'etl-parquet-to-json-${suffix}',
    Arguments: {
      '--input-path': \`s3://\${process.env.DATA_BUCKET}/\${fileResult.Item.s3Key}\`,
      '--output-path': \`s3://\${process.env.DATA_BUCKET}/processed-files/\${fileId}/\`,
      '--job-id': jobId
    }
  }).promise();

  await dynamodb.put({
    TableName: process.env.JOBS_TABLE,
    Item: {
      jobId,
      fileId,
      jobName: 'etl-parquet-to-json-${suffix}',
      glueJobRunId: jobRunResult.JobRunId,
      status: 'RUNNING',
      startTime: new Date().toISOString(),
      outputS3Key: \`processed-files/\${fileId}/transformed.json\`
    }
  }).promise();

  await dynamodb.update({
    TableName: process.env.FILES_TABLE,
    Key: { fileId },
    UpdateExpression: 'SET #status = :status',
    ExpressionAttributeNames: { '#status': 'status' },
    ExpressionAttributeValues: { ':status': 'PROCESSING' }
  }).promise();

  return {
    statusCode: 200,
    headers: corsHeaders,
    body: JSON.stringify({ jobId, status: 'RUNNING' })
  };
}

async function handleFilesList(event) {
  const filesResult = await dynamodb.scan({
    TableName: process.env.FILES_TABLE
  }).promise();

  const files = await Promise.all(filesResult.Items.map(async (file) => {
    const jobsResult = await dynamodb.scan({
      TableName: process.env.JOBS_TABLE,
      FilterExpression: 'fileId = :fileId',
      ExpressionAttributeValues: { ':fileId': file.fileId }
    }).promise();

    return {
      ...file,
      jobs: jobsResult.Items || []
    };
  }));

  return {
    statusCode: 200,
    headers: corsHeaders,
    body: JSON.stringify(files)
  };
}

async function handleJobStatus(event) {
  const jobId = event.pathParameters.jobId;
  
  const jobResult = await dynamodb.get({
    TableName: process.env.JOBS_TABLE,
    Key: { jobId }
  }).promise();
  
  if (!jobResult.Item) {
    throw new Error('Job not found');
  }
  
  const glueJobRun = await glue.getJobRun({
    JobName: jobResult.Item.jobName,
    RunId: jobResult.Item.glueJobRunId
  }).promise();
  
  const status = glueJobRun.JobRun.JobRunState;
  
  if (status !== jobResult.Item.status) {
    await dynamodb.update({
      TableName: process.env.JOBS_TABLE,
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
        TableName: process.env.FILES_TABLE,
        Key: { fileId: jobResult.Item.fileId },
        UpdateExpression: 'SET #status = :status',
        ExpressionAttributeNames: { '#status': 'status' },
        ExpressionAttributeValues: { ':status': 'COMPLETED' }
      }).promise();
    } else if (status === 'FAILED') {
      await dynamodb.update({
        TableName: process.env.FILES_TABLE,
        Key: { fileId: jobResult.Item.fileId },
        UpdateExpression: 'SET #status = :status',
        ExpressionAttributeNames: { '#status': 'status' },
        ExpressionAttributeValues: { ':status': 'FAILED' }
      }).promise();
    }
  }
  
  return {
    statusCode: 200,
    headers: corsHeaders,
    body: JSON.stringify({ jobId, status, glueJobRun: glueJobRun.JobRun })
  };
}

async function handleFileDownload(event) {
  const fileId = event.pathParameters.fileId;
  
  const fileResult = await dynamodb.get({
    TableName: process.env.FILES_TABLE,
    Key: { fileId }
  }).promise();
  
  if (!fileResult.Item || fileResult.Item.status !== 'COMPLETED') {
    throw new Error('File not ready for download');
  }
  
  const s3Key = \`processed-files/\${fileId}/transformed.json\`;
  
  const signedUrl = s3.getSignedUrl('getObject', {
    Bucket: process.env.DATA_BUCKET,
    Key: s3Key,
    Expires: 3600
  });
  
  return {
    statusCode: 200,
    headers: corsHeaders,
    body: JSON.stringify({ downloadUrl: signedUrl })
  };
}
      `),
      role: lambdaRole,
      environment: {
        FILES_TABLE: filesTable.tableName,
        JOBS_TABLE: jobsTable.tableName,
        DATA_BUCKET: dataBucket.bucketName
      },
      timeout: cdk.Duration.minutes(5)
    });

    // Glue Job
    const glueJob = new glue.CfnJob(this, `GlueJob${suffix}`, {
      name: `etl-parquet-to-json-${suffix}`,
      role: glueRole.roleArn,
      command: {
        name: 'glueetl',
        scriptLocation: `s3://${glueScriptBucket.bucketName}/parquet_to_json.py`,
        pythonVersion: '3'
      },
      defaultArguments: {
        '--job-language': 'python',
        '--job-bookmark-option': 'job-bookmark-disable',
        '--enable-metrics': 'true',
        '--enable-continuous-cloudwatch-log': 'true',
        '--TempDir': `s3://${dataBucket.bucketName}/temp/`
      },
      glueVersion: '4.0',
      maxRetries: 0,
      timeout: 30,
      workerType: 'G.1X',
      numberOfWorkers: 2
    });

    // API Gateway
    const api = new apigateway.RestApi(this, `EtlApi${suffix}`, {
      restApiName: `etl-pipeline-api-${suffix}`,
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['*']
      }
    });

    const apiIntegration = new apigateway.LambdaIntegration(apiLambda);
    api.root.addProxy({
      defaultIntegration: apiIntegration,
      anyMethod: true
    });

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'API Gateway URL'
    });

    new cdk.CfnOutput(this, 'DataBucketName', {
      value: dataBucket.bucketName,
      description: 'S3 Data Bucket Name'
    });
  }
}
