import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.TABLE_NAME!;

export async function handler(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const orderId = event.pathParameters?.orderId;

  if (!orderId) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "Missing orderId" }),
    };
  }

  const result = await docClient.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { OrderId: orderId },
    })
  );

  if (!result.Item) {
    console.log(JSON.stringify({ event: "order_not_found", orderId }));
    return {
      statusCode: 404,
      body: JSON.stringify({ error: "Order not found" }),
    };
  }

  console.log(JSON.stringify({ event: "order_retrieved", orderId }));
  return { statusCode: 200, body: JSON.stringify(result.Item) };
}
