import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  BatchWriteCommand,
} from "@aws-sdk/lib-dynamodb";
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { randomUUID } from "crypto";

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.TABLE_NAME!;
const MAX_ORDERS = 25; // DynamoDB BatchWrite limit

interface OrderInput {
  customerId: string;
  items: Array<{ sku: string; quantity: number; price: number }>;
}

export async function handler(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  if (!event.body) {
    return { statusCode: 400, body: JSON.stringify({ error: "Missing body" }) };
  }

  const { orders }: { orders: OrderInput[] } = JSON.parse(event.body);

  if (!Array.isArray(orders) || orders.length === 0) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "orders array is required" }),
    };
  }

  if (orders.length > MAX_ORDERS) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: `Maximum ${MAX_ORDERS} orders per request` }),
    };
  }

  const now = new Date().toISOString();
  const created = orders.map((order) => {
    const total = order.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    return {
      OrderId: randomUUID(),
      CustomerId: order.customerId,
      Items: order.items,
      Total: total,
      Status: "pending",
      CreatedAt: now,
    };
  });

  console.log("Bulk create request", { orderCount: created.length });

  await docClient.send(
    new BatchWriteCommand({
      RequestItems: {
        [TABLE_NAME]: created.map((item) => ({
          PutRequest: { Item: item },
        })),
      },
    })
  );

  console.log("Bulk create success", { orderIds: created.map((o) => o.OrderId) });

  return {
    statusCode: 201,
    body: JSON.stringify({
      created: created.map((o) => ({
        orderId: o.OrderId,
        total: o.Total,
        status: o.Status,
      })),
    }),
  };
}
