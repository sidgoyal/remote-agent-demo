import { handler } from "../src/bulk-orders";
import type { APIGatewayProxyEvent } from "aws-lambda";

jest.mock("@aws-sdk/lib-dynamodb", () => {
  const actual = jest.requireActual("@aws-sdk/lib-dynamodb");
  return {
    ...actual,
    DynamoDBDocumentClient: { from: () => ({ send: jest.fn().mockResolvedValue({}) }) },
  };
});

process.env.TABLE_NAME = "test-table";

describe("POST /orders/bulk", () => {
  it("should return 400 if body is missing", async () => {
    const event = { body: null } as APIGatewayProxyEvent;
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
  });

  it("should return 400 if orders is not an array", async () => {
    const event = {
      body: JSON.stringify({ orders: "not-array" }),
    } as APIGatewayProxyEvent;
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
  });

  it("should return 400 if orders exceeds 25", async () => {
    const orders = Array.from({ length: 26 }, (_, i) => ({
      customerId: `cust-${i}`,
      items: [{ sku: "A", quantity: 1, price: 10 }],
    }));
    const event = {
      body: JSON.stringify({ orders }),
    } as APIGatewayProxyEvent;
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    expect(JSON.parse(result.body).error).toContain("25");
  });

  it("should return 201 with valid batch", async () => {
    const event = {
      body: JSON.stringify({
        orders: [
          { customerId: "cust-1", items: [{ sku: "A", quantity: 2, price: 5 }] },
          { customerId: "cust-2", items: [{ sku: "B", quantity: 1, price: 20 }] },
        ],
      }),
    } as APIGatewayProxyEvent;
    const result = await handler(event);
    expect(result.statusCode).toBe(201);
    const body = JSON.parse(result.body);
    expect(body.created).toHaveLength(2);
    expect(body.created[0].total).toBe(10);
    expect(body.created[1].total).toBe(20);
    expect(body.created[0].status).toBe("pending");
  });
});
