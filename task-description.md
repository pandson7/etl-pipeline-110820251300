# ETL Pipeline Project Task Description

## Project Overview
Create an ETL pipeline using AWS Glue that processes files in parquet format, transforms the data to JSON, and finally stores results with metadata information in the backend. Use DynamoDB for storing metadata. Additionally, build a Simple frontend to upload files, trigger ETL jobs, and view results.

## Key Requirements
1. AWS Glue ETL pipeline for parquet to JSON transformation
2. DynamoDB for metadata storage
3. Simple frontend for file upload, job triggering, and result viewing
4. End-to-end testing with sample files from ~/ea_sample_docs/etl_docs
5. Complete integration testing and validation

## Sample Data Location
~/ea_sample_docs/etl_docs

## Mandatory Validation Requirements
1. End-to-End Testing: MUST test the complete workflow using actual sample files
2. Functional Verification: Verify each component works
3. Download Validation: Downloaded files must contain actual transformed data
4. Integration Testing: Ensure frontend -> backend -> AWS services integration works
5. Error Handling: Test and fix any failures during validation
6. Success Criteria: Only mark complete when entire pipeline processes real data successfully

## Project Folder
/home/pandson/echo-architect-artifacts/etl-pipeline-110820251300
