# Orders API Demo (Remote Agent)

A REST API for managing orders — API Gateway + Lambda + DynamoDB.

## Structure

```
remote-agent-demo/
├── api/              # Lambda handlers
│   ├── src/
│   │   ├── create-order.ts
│   │   └── get-order.ts
│   └── test/
│       └── create-order.test.ts
├── cdk/              # Infrastructure (CDK)
│   └── lib/stack.ts
└── frontend/         # Simple dashboard (optional)
    └── src/index.html
```

## Existing Endpoints

- `POST /orders` — Create a single order
- `GET /orders/{orderId}` — Get an order by ID

## For the Demo

This is the starting repo the agent clones into the remote sandbox. The demo asks the agent to:

1. Add `POST /orders/bulk` endpoint (`api/src/bulk-orders.ts`)
2. Implement BatchWriteItem with chunking (max 25 per batch)
3. Add input validation
4. Update CDK stack with new Lambda + route (`cdk/lib/stack.ts`)
5. Write tests (`api/test/bulk-orders.test.ts`)
6. Deploy, debug from console, fix, redeploy
7. Push to PR-ready branch

## The Intentional Bug

When the agent first implements bulk orders, it will likely use `orderId` (lowercase) as the DynamoDB key — but the table uses `OrderId` (capital O). This causes a ValidationException visible in CloudWatch. The agent debugs from console context and fixes it.

## Deployment

```bash
cd api && npm install && npm run build
cd ../cdk && npm install && cdk deploy
```
