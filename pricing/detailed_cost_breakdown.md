# ETL Pipeline Solution - Detailed Cost Breakdown

## Executive Summary

This ETL pipeline solution provides a cost-effective way to process parquet files and convert them to JSON format using AWS managed services. The solution scales automatically based on usage and follows a pay-as-you-go pricing model.

## Architecture Components

- **AWS Glue**: ETL job execution and data catalog
- **Amazon S3**: File storage (raw parquet and processed JSON)
- **Amazon DynamoDB**: Metadata storage for files and jobs
- **IAM**: Security and access control

## Detailed Cost Analysis

### 1. AWS Glue ETL Jobs

**Pricing**: $0.44 per DPU-Hour

**Configuration**: 
- Worker Type: G.1X (2 DPU per worker)
- Number of Workers: 2
- Total DPU per job: 2 DPU
- Average runtime: 5 minutes per file

**Cost Calculations**:

| Usage Level | Files/Month | DPU-Hours | Monthly Cost |
|-------------|-------------|-----------|--------------|
| Low         | 10          | 1.67      | $0.73        |
| Medium      | 50          | 8.33      | $3.67        |
| High        | 200         | 33.33     | $14.67       |

**Calculation**: Files × 5 minutes × 2 DPU ÷ 60 minutes × $0.44

### 2. AWS Glue Data Catalog

**Pricing**: 
- Storage: $0.01 per 100,000 objects per month
- Requests: $0.001 per 1,000 requests (after 1M free)

**Cost Calculations**:

| Usage Level | Objects | Requests | Storage Cost | Request Cost | Total Cost |
|-------------|---------|----------|--------------|--------------|------------|
| Low         | 100     | 1,000    | $0.00        | $0.00        | $0.00      |
| Medium      | 500     | 5,000    | $0.01        | $0.00        | $0.01      |
| High        | 2,000   | 20,000   | $0.02        | $0.00        | $0.02      |

*Note: All usage levels fall within the free tier for requests (1M/month)*

### 3. Amazon S3 Storage

**Pricing**: $0.023 per GB-month (first 50TB)

**File Size Assumptions**:
- Raw parquet file: 100MB average
- Processed JSON file: 120MB average (20% larger)
- Total per file pair: 220MB

**Cost Calculations**:

| Usage Level | Files/Month | Storage (GB) | Monthly Cost |
|-------------|-------------|--------------|--------------|
| Low         | 10          | 2.2          | $0.05        |
| Medium      | 50          | 11.0         | $0.25        |
| High        | 200         | 44.0         | $1.01        |

**Note**: Assumes 1-month retention. For longer retention, multiply by retention months.

### 4. Amazon S3 Requests

**Pricing**: 
- PUT requests: $0.005 per 1,000 requests
- GET requests: $0.0004 per 1,000 requests

**Request Assumptions**:
- 2 PUT requests per file (upload parquet + store JSON)
- 5 GET requests per file (download, status checks)

**Cost Calculations**:

| Usage Level | Files/Month | PUT Requests | GET Requests | PUT Cost | GET Cost | Total Cost |
|-------------|-------------|--------------|--------------|----------|----------|------------|
| Low         | 10          | 20           | 50           | $0.0001  | $0.00002 | $0.0001    |
| Medium      | 50          | 100          | 250          | $0.0005  | $0.0001  | $0.0006    |
| High        | 200         | 400          | 1,000        | $0.002   | $0.0004  | $0.0024    |

### 5. Amazon DynamoDB

**Pricing**: 
- Read requests: $0.125 per million RRU
- Write requests: $0.625 per million WRU  
- Storage: $0.25 per GB-month (after 25GB free)

**Usage Assumptions**:
- 10 read requests per file (status checks, metadata retrieval)
- 2 write requests per file (initial record + completion update)
- 1KB average record size

**Cost Calculations**:

| Usage Level | Files/Month | Read RRU | Write WRU | Storage (GB) | Read Cost | Write Cost | Storage Cost | Total Cost |
|-------------|-------------|----------|-----------|--------------|-----------|------------|--------------|------------|
| Low         | 10          | 100      | 20        | 0.001        | $0.00001  | $0.00001   | $0.00        | $0.00002   |
| Medium      | 50          | 500      | 100       | 0.005        | $0.00006  | $0.00006   | $0.00        | $0.00012   |
| High        | 200         | 2,000    | 400       | 0.02         | $0.00025  | $0.00025   | $0.00        | $0.0005    |

*Note: All usage levels fall within the free tier (25GB storage, 2.5M read RRU, 1M write WRU)*

## Total Monthly Cost Summary

| Usage Level | Glue ETL | Glue Catalog | S3 Storage | S3 Requests | DynamoDB | **Total** |
|-------------|----------|--------------|------------|-------------|----------|-----------|
| **Low**     | $0.73    | $0.00        | $0.05      | $0.0001     | $0.00    | **$0.78** |
| **Medium**  | $3.67    | $0.01        | $0.25      | $0.0006     | $0.00    | **$3.93** |
| **High**    | $14.67   | $0.02        | $1.01      | $0.0024     | $0.00    | **$15.70**|

## Annual Cost Projections

| Usage Level | Monthly Cost | Annual Cost |
|-------------|--------------|-------------|
| Low         | $0.78        | $9.36       |
| Medium      | $3.93        | $47.16      |
| High        | $15.70       | $188.40     |

## Cost Optimization Recommendations

### Immediate Actions
1. **Optimize Glue Job Runtime**: Profile and optimize transformation logic to reduce processing time
2. **Right-size Workers**: Consider G.025X workers for smaller files to reduce DPU costs
3. **Implement S3 Lifecycle Policies**: Move older files to cheaper storage classes (IA, Glacier)

### Long-term Strategies
1. **Use AWS Glue Flex**: For batch jobs that can tolerate longer startup times (up to 40% cost savings)
2. **Implement Data Archiving**: Automatically delete or archive processed files after retention period
3. **Monitor and Alert**: Set up CloudWatch cost alarms and budget notifications

### Free Tier Benefits
- **DynamoDB**: 25GB storage + 2.5M read + 1M write requests free monthly
- **Glue Catalog**: 1M requests free monthly
- **S3**: No free tier for storage, but minimal request costs for small volumes

## Scaling Considerations

The solution scales linearly with file volume. Key cost drivers:
1. **Primary**: AWS Glue DPU-hours (93% of total cost at medium usage)
2. **Secondary**: S3 storage costs (6% of total cost)
3. **Minimal**: DynamoDB and S3 requests (<1% combined)

## Risk Factors

- **File Size Variations**: Larger files increase processing time and storage costs
- **Processing Complexity**: Complex transformations increase DPU-hour consumption  
- **Retention Policies**: Longer retention significantly increases S3 storage costs
- **Error Handling**: Failed jobs still consume DPU-hours

## Conclusion

This ETL pipeline solution offers predictable, usage-based pricing starting at under $1/month for low volumes. The primary cost driver is AWS Glue processing time, making optimization of transformation logic the highest impact cost reduction strategy.
