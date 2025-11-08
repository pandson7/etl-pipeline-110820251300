#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { EtlPipelineStack110820251300 } from '../lib/infrastructure-stack';

const app = new cdk.App();
new EtlPipelineStack110820251300(app, 'EtlPipelineStack110820251300', {});
