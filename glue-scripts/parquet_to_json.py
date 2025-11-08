import sys
import boto3
from awsglue.transforms import *
from awsglue.utils import getResolvedOptions
from pyspark.context import SparkContext
from awsglue.context import GlueContext
from awsglue.job import Job
from awsglue.dynamicframe import DynamicFrame
import json

args = getResolvedOptions(sys.argv, ['JOB_NAME', 'input-path', 'output-path', 'job-id'])

sc = SparkContext()
glueContext = GlueContext(sc)
spark = glueContext.spark_session
job = Job(glueContext)
job.init(args['JOB_NAME'], args)

# Initialize DynamoDB client
dynamodb = boto3.resource('dynamodb')
jobs_table = dynamodb.Table('etl-jobs-110820251300')

try:
    # Read parquet file from S3
    input_path = args['input_path']
    output_path = args['output_path']
    job_id = args['job_id']
    
    print(f"Reading parquet file from: {input_path}")
    
    # Create dynamic frame from S3
    datasource = glueContext.create_dynamic_frame.from_options(
        format_options={"multiline": False},
        connection_type="s3",
        format="parquet",
        connection_options={"paths": [input_path], "recurse": True},
        transformation_ctx="datasource"
    )
    
    print(f"Schema: {datasource.printSchema()}")
    print(f"Record count: {datasource.count()}")
    
    # Convert to DataFrame for easier manipulation
    df = datasource.toDF()
    
    # Convert DataFrame back to DynamicFrame
    dynamic_frame = DynamicFrame.fromDF(df, glueContext, "dynamic_frame")
    
    # Write as JSON to S3
    print(f"Writing JSON file to: {output_path}")
    
    glueContext.write_dynamic_frame.from_options(
        frame=dynamic_frame,
        connection_type="s3",
        format="json",
        connection_options={"path": output_path, "partitionKeys": []},
        transformation_ctx="datasink"
    )
    
    print("ETL job completed successfully")
    
    # Update job status in DynamoDB
    jobs_table.update_item(
        Key={'jobId': job_id},
        UpdateExpression='SET #status = :status, endTime = :endTime',
        ExpressionAttributeNames={'#status': 'status'},
        ExpressionAttributeValues={
            ':status': 'SUCCEEDED',
            ':endTime': str(spark.sql("SELECT current_timestamp()").collect()[0][0])
        }
    )
    
except Exception as e:
    print(f"Error in ETL job: {str(e)}")
    
    # Update job status to FAILED in DynamoDB
    jobs_table.update_item(
        Key={'jobId': job_id},
        UpdateExpression='SET #status = :status, endTime = :endTime, errorMessage = :error',
        ExpressionAttributeNames={'#status': 'status'},
        ExpressionAttributeValues={
            ':status': 'FAILED',
            ':endTime': str(spark.sql("SELECT current_timestamp()").collect()[0][0]),
            ':error': str(e)
        }
    )
    
    raise e

job.commit()
