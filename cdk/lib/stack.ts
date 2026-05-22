import * as cdk from "aws-cdk-lib";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import type { Construct } from "constructs";

export class OrdersApiStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const table = new dynamodb.Table(this, "OrdersTable", {
      partitionKey: { name: "OrderId", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const createOrderFn = new lambda.Function(this, "CreateOrder", {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "create-order.handler",
      code: lambda.Code.fromAsset("../api/dist/src"),
      timeout: cdk.Duration.seconds(10),
      environment: { TABLE_NAME: table.tableName },
    });

    const getOrderFn = new lambda.Function(this, "GetOrder", {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "get-order.handler",
      code: lambda.Code.fromAsset("../api/dist/src"),
      timeout: cdk.Duration.seconds(10),
      environment: { TABLE_NAME: table.tableName },
    });

    const bulkCreateOrderFn = new lambda.Function(this, "BulkCreateOrder", {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "bulk-create-order.handler",
      code: lambda.Code.fromAsset("../api/dist/src"),
      timeout: cdk.Duration.seconds(10),
      environment: { TABLE_NAME: table.tableName },
    });

    table.grantWriteData(createOrderFn);
    table.grantWriteData(bulkCreateOrderFn);
    table.grantReadData(getOrderFn);

    const api = new apigateway.RestApi(this, "OrdersApi", {
      restApiName: "Orders API",
    });

    const orders = api.root.addResource("orders");
    orders.addMethod("POST", new apigateway.LambdaIntegration(createOrderFn));

    const bulk = orders.addResource("bulk");
    bulk.addMethod("POST", new apigateway.LambdaIntegration(bulkCreateOrderFn));

    const order = orders.addResource("{orderId}");
    order.addMethod("GET", new apigateway.LambdaIntegration(getOrderFn));

    new cdk.CfnOutput(this, "ApiUrl", { value: api.url });
    new cdk.CfnOutput(this, "TableName", { value: table.tableName });
  }
}
