import { mockClient } from "aws-sdk-client-mock";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import type { APIGatewayProxyEvent } from "aws-lambda";

const ddbMock = mockClient(DynamoDBDocumentClient);

process.env.TABLE_NAME = "TestTable";

import { handler } from "../src/create-order";

beforeEach(() => {
  ddbMock.reset();
  ddbMock.on(PutCommand).resolves({});
});

describe("POST /orders", () => {
  it("should return 400 if body is missing", async () => {
    const event = { body: null } as APIGatewayProxyEvent;
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
  });

  it("should return 400 if customerId is missing", async () => {
    const event = {
      body: JSON.stringify({ items: [{ sku: "A", quantity: 1, price: 10 }] }),
    } as APIGatewayProxyEvent;
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
  });

  it("should return 201 with valid input", async () => {
    const event = {
      body: JSON.stringify({
        customerId: "cust-123",
        items: [
          { sku: "WIDGET-A", quantity: 2, price: 9.99 },
          { sku: "GADGET-B", quantity: 1, price: 24.99 },
        ],
      }),
    } as APIGatewayProxyEvent;
    const result = await handler(event);
    expect(result.statusCode).toBe(201);
    const body = JSON.parse(result.body);
    expect(body.orderId).toBeDefined();
    expect(body.total).toBe(44.97);
    expect(body.status).toBe("pending");
  });
});
