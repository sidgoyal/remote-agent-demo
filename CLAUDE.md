# Orders API

## Overview

REST API for managing customer orders. Built with API Gateway + Lambda + DynamoDB.

## Architecture

- **API Gateway** → **Lambda handlers** → **DynamoDB (OrdersTable)**
- Each endpoint has its own Lambda function for independent scaling

## Project Structure

- `api/` — Lambda handler code (TypeScript)
- `cdk/` — AWS CDK infrastructure
- `frontend/` — Simple dashboard showing API status

## Endpoints

| Method | Path | Handler | Status |
|--------|------|---------|--------|
| POST | /orders | create-order.ts | Deployed |
| GET | /orders/{orderId} | get-order.ts | Deployed |
| POST | /orders/bulk | bulk-orders.ts | Deployed |

## Development

```bash
# Build handlers
cd api && npm install && npm run build

# Run tests
cd api && npm test

# Deploy infrastructure
cd cdk && npm install && cdk deploy
```

## DynamoDB Table Schema

- Partition key: `OrderId` (String) — **Note: capital 'O'**
- Billing: On-demand (PAY_PER_REQUEST)

## Order Model

```typescript
interface Order {
  OrderId: string;       // UUID, generated server-side
  CustomerId: string;    // Required
  Items: Array<{
    sku: string;
    quantity: number;
    price: number;
  }>;
  Total: number;         // Calculated server-side
  Status: string;        // "pending" | "completed" | "cancelled"
  CreatedAt: string;     // ISO 8601
}
```

## Coding Standards

- TypeScript strict mode
- AWS SDK v3 with modular imports
- All handlers must validate input and return proper HTTP status codes
- Unit tests for each handler (mock DynamoDB client)
- Use `randomUUID()` from `crypto` for IDs
- Error responses: `{ error: "DESCRIPTION" }`
- DynamoDB keys use PascalCase (`OrderId`, not `orderId`)

## Conventions

- One handler per file in `api/src/`
- Tests mirror source structure in `api/test/`
- CDK stack in `cdk/lib/stack.ts`
- New endpoints need: handler + CDK route + tests
