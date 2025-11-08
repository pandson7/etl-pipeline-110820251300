# ETL Pipeline Solution Cost Analysis Estimate Report

## Service Overview

ETL Pipeline Solution is a fully managed, serverless service that allows you to This project uses multiple AWS services.. This service follows a pay-as-you-go pricing model, making it cost-effective for various workloads.

## Pricing Model

This cost analysis estimate is based on the following pricing model:
- **ON DEMAND** pricing (pay-as-you-go) unless otherwise specified
- Standard service configurations without reserved capacity or savings plans
- No caching or optimization techniques applied

## Assumptions

- Standard ON DEMAND pricing model for all services
- US East (N. Virginia) region for all resources
- G.1X worker type for AWS Glue jobs with 2 workers
- Average parquet file size of 100MB
- Average JSON output file size of 120MB (20% larger than parquet)
- ETL job runtime of 5 minutes per file on average
- DynamoDB on-demand pricing for metadata storage
- S3 Standard storage class for all files
- No data transfer costs between services in same region
- No backup or versioning costs included

## Limitations and Exclusions

- Data transfer costs between regions
- S3 backup and versioning costs
- CloudWatch monitoring and logging costs
- Development and testing environment costs
- Lambda function costs (if using serverless backend)
- API Gateway costs (if using serverless architecture)
- Network load balancer costs
- Reserved instance or Savings Plans discounts

## Cost Breakdown

### Unit Pricing Details

| Service | Resource Type | Unit | Price | Free Tier |
|---------|--------------|------|-------|------------|
| AWS Glue ETL Jobs | Etl Jobs | DPU-Hour | $0.44 | No free tier for AWS Glue ETL jobs |
| AWS Glue Data Catalog | Storage | 100,000 objects per month | $0.01 | First 1 million requests per month free |
| AWS Glue Data Catalog | Requests | 1,000 requests | $0.001 | First 1 million requests per month free |
| Amazon S3 Storage | Storage | GB-month (first 50TB) | $0.023 | No free tier for S3 Standard storage |
| Amazon S3 Requests | Put Requests | 1,000 requests | $0.005 | No free tier for S3 requests |
| Amazon S3 Requests | Get Requests | 1,000 requests | $0.0004 | No free tier for S3 requests |
| Amazon DynamoDB | Read Requests | million read request read requests | $0.125 | 25GB storage free, 2.5M read and 1M write requests free per month |
| Amazon DynamoDB | Write Requests | million write request write requests | $0.625 | 25GB storage free, 2.5M read and 1M write requests free per month |
| Amazon DynamoDB | Storage | GB-month (after 25GB free) | $0.25 | 25GB storage free, 2.5M read and 1M write requests free per month |

### Cost Calculation

| Service | Usage | Calculation | Monthly Cost |
|---------|-------|-------------|-------------|
| AWS Glue ETL Jobs | Processing files with 2 G.1X workers, 5 minutes average runtime per job (Low: 10 files × 5 min × 2 DPU = 1.67 DPU-hours, Medium: 50 files × 5 min × 2 DPU = 8.33 DPU-hours, High: 200 files × 5 min × 2 DPU = 33.33 DPU-hours) | DPU-hours × $0.44 per DPU-hour | N/A |
| AWS Glue Data Catalog | Metadata storage for files and job information (Low: 100 objects, 1,000 requests, Medium: 500 objects, 5,000 requests, High: 2,000 objects, 20,000 requests) | Objects × $0.01/100K + Requests × $0.001/1K (after free tier) | N/A |
| Amazon S3 Storage | Raw parquet files and processed JSON files storage (Low: 10 files × 100MB + 10 files × 120MB = 2.2GB × 10 months retention, Medium: 50 files × 100MB + 50 files × 120MB = 11GB × 10 months retention, High: 200 files × 100MB + 200 files × 120MB = 44GB × 10 months retention) | Total GB × $0.023 per GB-month | N/A |
| Amazon S3 Requests | PUT requests for file uploads and GET requests for downloads (Low: 20 PUT + 100 GET requests, Medium: 100 PUT + 500 GET requests, High: 400 PUT + 2,000 GET requests) | PUT requests × $0.005/1K + GET requests × $0.0004/1K | N/A |
| Amazon DynamoDB | Metadata storage for files and jobs with on-demand pricing (Low: 100K reads, 20K writes, 0.1GB storage, Medium: 500K reads, 100K writes, 0.5GB storage, High: 2M reads, 400K writes, 2GB storage) | Read RRU × $0.125/1M + Write WRU × $0.625/1M + Storage GB × $0.25 (after free tier) | N/A |

### Free Tier

Free tier information by service:
- **AWS Glue ETL Jobs**: No free tier for AWS Glue ETL jobs
- **AWS Glue Data Catalog**: First 1 million requests per month free
- **Amazon S3 Storage**: No free tier for S3 Standard storage
- **Amazon S3 Requests**: No free tier for S3 requests
- **Amazon DynamoDB**: 25GB storage free, 2.5M read and 1M write requests free per month

## Cost Scaling with Usage

The following table illustrates how cost estimates scale with different usage levels:

| Service | Low Usage | Medium Usage | High Usage |
|---------|-----------|--------------|------------|
| AWS Glue ETL Jobs | Varies | Varies | Varies |
| AWS Glue Data Catalog | Varies | Varies | Varies |
| Amazon S3 Storage | Varies | Varies | Varies |
| Amazon S3 Requests | Varies | Varies | Varies |
| Amazon DynamoDB | Varies | Varies | Varies |

### Key Cost Factors

- **AWS Glue ETL Jobs**: Processing files with 2 G.1X workers, 5 minutes average runtime per job
- **AWS Glue Data Catalog**: Metadata storage for files and job information
- **Amazon S3 Storage**: Raw parquet files and processed JSON files storage
- **Amazon S3 Requests**: PUT requests for file uploads and GET requests for downloads
- **Amazon DynamoDB**: Metadata storage for files and jobs with on-demand pricing

## Projected Costs Over Time

The following projections show estimated monthly costs over a 12-month period based on different growth patterns:

Insufficient data to generate cost projections. See Custom Analysis Data section for available cost information.

## Detailed Cost Analysis

### Pricing Model

ON DEMAND


### Exclusions

- Data transfer costs between regions
- S3 backup and versioning costs
- CloudWatch monitoring and logging costs
- Development and testing environment costs
- Lambda function costs (if using serverless backend)
- API Gateway costs (if using serverless architecture)
- Network load balancer costs
- Reserved instance or Savings Plans discounts

### Recommendations

#### Immediate Actions

- Monitor AWS Glue job execution time and optimize transformation logic to reduce DPU-hours
- Implement S3 lifecycle policies to transition older files to cheaper storage classes
- Use S3 Intelligent Tiering for automatic cost optimization based on access patterns
- Consider using smaller Glue worker types (G.025X) for smaller files to reduce costs
#### Best Practices

- Set up CloudWatch alarms for cost monitoring and budget alerts
- Use AWS Cost Explorer to track spending trends across services
- Implement data retention policies to automatically delete old files
- Consider using AWS Glue Flex for batch jobs that can tolerate longer startup times
- Optimize DynamoDB table design to minimize read/write request units
- Use S3 request metrics to optimize access patterns and reduce request costs



## Cost Optimization Recommendations

### Immediate Actions

- Monitor AWS Glue job execution time and optimize transformation logic to reduce DPU-hours
- Implement S3 lifecycle policies to transition older files to cheaper storage classes
- Use S3 Intelligent Tiering for automatic cost optimization based on access patterns

### Best Practices

- Set up CloudWatch alarms for cost monitoring and budget alerts
- Use AWS Cost Explorer to track spending trends across services
- Implement data retention policies to automatically delete old files

## Conclusion

By following the recommendations in this report, you can optimize your ETL Pipeline Solution costs while maintaining performance and reliability. Regular monitoring and adjustment of your usage patterns will help ensure cost efficiency as your workload evolves.
