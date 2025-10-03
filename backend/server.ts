import express, { Request, Response } from 'express';
import cors from 'cors';
import { setTimeout } from 'timers/promises';

//Status Types
type OrderStatus = 'Pending' | 'Processing' | 'Completed';

interface Order {
  id: number;
  clientName: string;
  productName: string;
  price: number;
  status: OrderStatus;
  createdAt: Date;
}

interface NewOrderPayload {
    clientName: string;
    productName: string;
    price: number;
}

//In-Memory Storage and State
const app = express();
const PORT = 3001;
let orders: Order[] = [];
let nextOrderId = 1001;

//Server Setup
// Configure CORS to allow the React app (on port 5173) to connect
app.use(cors({
    origin: 'http://localhost:5173'
}));
app.use(express.json());

//simulate the delayed status update
const processOrder = async (orderId: number) => {
    // 1. Wait 2 seconds and transition to 'Processing'
    console.log(`Order ${orderId}: Waiting 2s for Processing...`);
    await setTimeout(2000);

    let orderIndex = orders.findIndex(o => o.id === orderId);
    if (orderIndex !== -1) {
        orders[orderIndex].status = 'Processing';
        console.log(`Order ${orderId}: Status updated to Processing.`);
    }

    // 2. Wait 8 more seconds and transition to 'Completed'
    console.log(`Order ${orderId}: Waiting 8s for Completion...`);
    await setTimeout(8000);

    orderIndex = orders.findIndex(o => o.id === orderId);
    if (orderIndex !== -1) {
        orders[orderIndex].status = 'Completed';
        console.log(`Order ${orderId}: Status updated to Completed!`);
    }
};

//Endpoints

//Submit a new order
app.post('/api/orders', (req: Request<{}, {}, NewOrderPayload>, res: Response) => {
    const { clientName, productName, price } = req.body;

    if (!clientName || !productName || price === undefined) {
        return res.status(400).json({ error: 'Missing clientName, productName, or price.' });
    }

    const newOrder: Order = {
        id: nextOrderId++,
        clientName,
        productName,
        price,
        status: 'Pending',
        createdAt: new Date(),
    };

    orders.push(newOrder);

    //asynchronous processing simulation
    processOrder(newOrder.id)
        .catch(error => console.error(`Error processing order ${newOrder.id}:`, error));

    console.log(`New order submitted: ID ${newOrder.id}, Client: ${clientName}`);
    res.status(201).json(newOrder);
});

//Get all current orders
app.get('/api/orders', (req: Request, res: Response<Order[]>) => {
    // Sort by ID descending for newest first
    const sortedOrders = [...orders].sort((a, b) => b.id - a.id);
    res.json(sortedOrders);
});

// Default route
app.get('/', (req, res) => {
    res.send('Order Processing Backend is running.');
});

// --- Start Server ---
app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
    console.log('To run the frontend, start it on port 5173.');
});
