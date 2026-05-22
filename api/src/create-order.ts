import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { randomUUID } from "crypto";

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.TABLE_NAME!;

interface CreateOrderInput {
  customerId: string;
  items: Array<{ sku: string; quantity: number; price: number }>;
}

export async function handler(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  if (!event.body) {
    return { statusCode: 400, body: JSON.stringify({ error: "Missing body" }) };
  }

  const input: CreateOrderInput = JSON.parse(event.body);

  if (!input.customerId || !input.items?.length) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "customerId and items are required" }),
    };
  }

  const total = input.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const orderId = randomUUID();
  const now = new Date().toISOString();

  await docClient.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        OrderId: orderId,
        CustomerId: input.customerId,
        Items: input.items,
        Total: total,
        Status: "pending",
        CreatedAt: now,
      },
    })
  );

  console.log(JSON.stringify({ event: "order_created", orderId, customerId: input.customerId, total, itemCount: input.items.length }));

  return {
    statusCode: 201,
    body: JSON.stringify({ orderId, total, status: "pending", createdAt: now }),
  };
}
