import { mockClient } from "aws-sdk-client-mock";
import { DynamoDBDocumentClient, BatchWriteCommand } from "@aws-sdk/lib-dynamodb";
import type { APIGatewayProxyEvent } from "aws-lambda";

const ddbMock = mockClient(DynamoDBDocumentClient);

process.env.TABLE_NAME = "TestTable";

import { handler } from "../src/bulk-create-order";

beforeEach(() => {
  ddbMock.reset();
  ddbMock.on(BatchWriteCommand).resolves({});
});

describe("POST /orders/bulk", () => {
  it("should return 400 if body is missing", async () => {
    const event = { body: null } as APIGatewayProxyEvent;
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
  });

  it("should return 400 if orders is not an array", async () => {
    const event = { body: JSON.stringify({ orders: "bad" }) } as APIGatewayProxyEvent;
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
  });

  it("should return 400 if orders exceeds 25", async () => {
    const orders = Array.from({ length: 26 }, (_, i) => ({
      customerId: `cust-${i}`,
      items: [{ sku: "A", quantity: 1, price: 1 }],
    }));
    const event = { body: JSON.stringify({ orders }) } as APIGatewayProxyEvent;
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    expect(JSON.parse(result.body).error).toContain("25");
  });

  it("should return 201 with valid bulk input", async () => {
    const event = {
      body: JSON.stringify({
        orders: [
          { customerId: "cust-1", items: [{ sku: "A", quantity: 2, price: 10 }] },
          { customerId: "cust-2", items: [{ sku: "B", quantity: 1, price: 5 }] },
        ],
      }),
    } as APIGatewayProxyEvent;
    const result = await handler(event);
    expect(result.statusCode).toBe(201);
    const body = JSON.parse(result.body);
    expect(body.created).toHaveLength(2);
    expect(body.created[0].total).toBe(20);
    expect(body.created[1].total).toBe(5);
  });
});
