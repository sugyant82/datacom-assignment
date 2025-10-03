import React, { useState, useEffect, useCallback, useMemo } from 'react';

type OrderStatus = 'Pending' | 'Processing' | 'Completed';

interface Product {
  id: number;
  name: string;
  price: number;
}

interface Order {
  id: number;
  clientName: string;
  productName: string;
  price: number;
  status: OrderStatus;
  createdAt: string;
}

const PRODUCTS: Product[] = [
  { id: 1, name: 'Laptop', price: 999 },
  { id: 2, name: 'Phone', price: 699 },
  { id: 3, name: 'Headphones', price: 199 },
  { id: 4, name: 'Tablet', price: 499 },
];

const API_BASE_URL = 'http://localhost:3001/api/orders';

const formatPrice = (price: number) => `$${price.toFixed(2)}`;
const formatTimestamp = (dateString: string) => {
  if (!dateString) return 'N/A';
  try {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch (e) {
      return 'Invalid Date';
  }
};

const getStatusStyle = (status: OrderStatus): React.CSSProperties => {
  switch (status) {
    case 'Pending':
      return { border: '1px solid orange', color: 'orange', padding: '2px 5px' };
    case 'Processing':
      return { border: '1px solid blue', color: 'blue', padding: '2px 5px' };
    case 'Completed':
      return { border: '1px solid green', color: 'green', padding: '2px 5px' };
    default:
      return { border: '1px solid gray', color: 'gray', padding: '2px 5px' };
  }
};

interface OrderFormProps {
    clientName: string;
    setClientName: (name: string) => void;
    selectedProductId: number;
    setSelectedProductId: (id: number) => void;
    handleSubmit: (e: React.FormEvent) => Promise<void>;
    isSubmitting: boolean;
    networkError: string | null;
    formError: string | null;
    selectedProduct: Product;
}

const OrderForm: React.FC<OrderFormProps> = React.memo(({
    clientName,
    setClientName,
    selectedProductId,
    setSelectedProductId,
    handleSubmit,
    isSubmitting,
    networkError,
    formError,
    selectedProduct,
}) => {
    const sectionStyle: React.CSSProperties = { 
        padding: '10px', 
        border: '1px solid #ccc' 
    };
    const formGroupStyle: React.CSSProperties = { 
        marginBottom: '10px' 
    };
    const inputStyle: React.CSSProperties = { 
        width: '100%', 
        padding: '5px' 
    };
    const buttonStyle: React.CSSProperties = {
        width: '100%', 
        padding: '10px',
        marginTop: '10px',
        backgroundColor: isSubmitting ? '#ccc' : 'blue',
        color: 'white',
        border: 'none',
        cursor: isSubmitting ? 'not-allowed' : 'pointer'
    };
    const errorStyle: React.CSSProperties = {
        border: '1px solid red', 
        color: 'red', 
        padding: '5px', 
        marginTop: '10px'
    };
    const spinnerStyle: React.CSSProperties = {
        display: 'inline-block',
        marginRight: '8px',
    }

    return (
        <div style={sectionStyle}>
          <h2>New Order Submission</h2>
          <form onSubmit={handleSubmit}>
            <div style={formGroupStyle}>
              <label htmlFor="clientName">
                Customer Name
              </label>
              <input
                id="clientName"
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                required
                style={inputStyle}
                placeholder="e.g., Jane Doe"
                disabled={isSubmitting}
              />
            </div>

            <div style={formGroupStyle}>
              <label htmlFor="product">
                Product Selection
              </label>
              <select
                id="product"
                value={String(selectedProductId)} 
                onChange={(e) => setSelectedProductId(Number(e.target.value))}
                style={inputStyle} 
                disabled={isSubmitting}
              >
                {PRODUCTS.map(product => (
                  <option key={product.id} value={product.id}>
                    {product.name} ({formatPrice(product.price)})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || networkError !== null}
              style={buttonStyle}
            >
              {isSubmitting ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span id="spinner" style={spinnerStyle}>...</span>
                  <span>Submitting...</span>
                </div>
              ) : (
                <span>Submit Order ({formatPrice(selectedProduct.price)})</span>
              )}
            </button>
            
            {formError && (
              <div style={errorStyle} role="alert">
                {formError}
              </div>
            )}
          </form>
        </div>
      );
});

const App: React.FC = () => {
  const [clientName, setClientName] = useState('');
  const [selectedProductId, setSelectedProductId] = useState(PRODUCTS[0].id);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const selectedProduct = useMemo(() => 
    PRODUCTS.find(p => p.id === selectedProductId) || PRODUCTS[0], 
    [selectedProductId]
  );

  const fetchOrders = useCallback(async () => {
    try {
      const response = await fetch(API_BASE_URL);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const rawData = await response.json();
      
      console.log('--- Received Orders Data ---', rawData);
      
      let incomingOrders: any[] = [];
      
      if (Array.isArray(rawData)) {
          incomingOrders = rawData;
      } else if (rawData && typeof rawData === 'object') {
          incomingOrders = [rawData];
      } else {
          console.error('API response is not a recognized array or object format. Raw data received:', rawData);
          setNetworkError('Data format error from backend.');
          return;
      }

      const sanitizedOrders: Order[] = incomingOrders.map(item => ({
          id: typeof item.id === 'number' && item.id > 0 ? item.id : Date.now() * Math.random(),
          clientName: item.clientName || '',
          productName: item.productName || '',
          price: typeof item.price === 'number' ? item.price : 0,
          status: item.status || 'Pending',
          createdAt: item.createdAt || new Date().toISOString(),
      }));
      
      setOrders(sanitizedOrders);
      setNetworkError(null); 
    } catch (err) {
      setNetworkError('Could not connect to the backend (http://localhost:3001). Please ensure the Node.js server is running and accessible.');
    }
  }, []); 

  useEffect(() => {
    fetchOrders();
    const intervalId = setInterval(fetchOrders, 5000); 
    return () => clearInterval(intervalId);
  }, [fetchOrders]);

  useEffect(() => {
    if (orders.length > 0) {
        console.log(`--- Orders State Updated (${orders.length} items) ---`, orders);
    } else {
        console.log(`--- Orders State Updated (0 items) ---`);
    }
  }, [orders]);


  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null); 
    setNetworkError(null); 

    const trimmedClientName = clientName.trim();
    if (!trimmedClientName) {
      setFormError('Please enter a customer name.');
      return;
    }

    setIsSubmitting(true);

    const temporaryId = Date.now() * -1;
    const optimisticOrder: Order = {
        id: temporaryId,
        clientName: trimmedClientName,
        productName: selectedProduct.name,
        price: selectedProduct.price,
        status: 'Pending',
        createdAt: new Date().toISOString(), 
    };

    setOrders(prevOrders => [optimisticOrder, ...prevOrders]);


    try {
      const response = await fetch(API_BASE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          clientName: trimmedClientName,
          productName: selectedProduct.name,
          price: selectedProduct.price,
        }),
      });

      if (!response.ok) {
        throw new Error('Order submission failed on the server.');
      }

      setClientName('');
      fetchOrders(); 
    } catch (err) {
      setOrders(prevOrders => prevOrders.filter(order => order.id !== temporaryId));
      
      if (err instanceof Error && (err.message.includes('Failed to fetch') || err.message.includes('NetworkError'))) {
        setFormError('Failed to submit: Backend connection lost. Please check server.');
      } else {
        setFormError('Failed to submit order. Please try again.');
        console.error('Submission error:', err);
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [clientName, selectedProduct, fetchOrders]); 

  const OrdersList: React.FC = () => {
    const sectionStyle: React.CSSProperties = { 
        padding: '10px', 
        border: '1px solid #ccc',
        flex: '2',
        minWidth: '400px',
        overflowX: 'auto',
    };
    const errorStyle: React.CSSProperties = {
        border: '1px solid red', 
        color: 'red', 
        padding: '5px', 
        marginTop: '10px',
        textAlign: 'center'
    };

    return (
        <div style={sectionStyle}>
          <h2>Live Order Status ({orders.length} orders)</h2>
          
          {networkError && (
            <div style={errorStyle}>
              <strong>Connection Error:</strong> {networkError}
              <p style={{ marginTop: '5px', fontSize: '12px' }}>Orders list is stale until connection is restored.</p>
            </div>
          )}

          
          {orders.length === 0 && !networkError ? (
            <div style={{ textAlign: 'center', padding: '20px 0', color: '#777' }}>
              No orders submitted yet.
            </div>
          ) : orders.length === 0 && networkError ? (
             <div style={{ textAlign: 'center', padding: '20px 0', color: '#777' }}>
              Cannot load order data while the backend is disconnected.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '5px', borderBottom: '1px solid #333' }}>Order ID</th>
                  <th style={{ textAlign: 'left', padding: '5px', borderBottom: '1px solid #333' }}>Client Name</th>
                  <th style={{ textAlign: 'left', padding: '5px', borderBottom: '1px solid #333' }}>Product</th>
                  <th style={{ textAlign: 'left', padding: '5px', borderBottom: '1px solid #333' }}>Amount</th>
                  <th style={{ textAlign: 'left', padding: '5px', borderBottom: '1px solid #333' }}>Submitted</th>
                  <th style={{ textAlign: 'left', padding: '5px', borderBottom: '1px solid #333' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td style={{ padding: '5px', borderBottom: '1px solid #eee' }}>{order.id > 0 ? order.id : '...'}</td> 
                    <td style={{ padding: '5px', borderBottom: '1px solid #eee' }}>{order.clientName || 'N/A'}</td>
                    <td style={{ padding: '5px', borderBottom: '1px solid #eee' }}>{order.productName || 'N/A'}</td>
                    <td style={{ padding: '5px', borderBottom: '1px solid #eee' }}>{order.price ? formatPrice(order.price) : 'N/A'}</td>
                    <td style={{ padding: '5px', borderBottom: '1px solid #eee' }}>{order.createdAt ? formatTimestamp(order.createdAt) : 'N/A'}</td>
                    <td style={{ padding: '5px', borderBottom: '1px solid #eee' }}>
                      <span style={{ ...getStatusStyle(order.status) }}>
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      );
    }

  return (
    <div style={{ padding: '10px' }}>
      
      
      <header style={{ textAlign: 'center', marginBottom: '10px' }}>
        <h1>Live Order Processor</h1>
        <p>Basic interface showing live status updates.</p>
      </header>
      
      <div id="main-layout" style={{ display: 'flex', gap: '20px', margin: '0 auto', flexWrap: 'wrap' }}>
        
        <div style={{ flexBasis: '40%' }}>
          <OrderForm 
              clientName={clientName}
              setClientName={setClientName}
              selectedProductId={selectedProductId}
              setSelectedProductId={setSelectedProductId}
              handleSubmit={handleSubmit}
              isSubmitting={isSubmitting}
              networkError={networkError}
              formError={formError}
              selectedProduct={selectedProduct}
          />
        </div>
        
        <div style={{ flexBasis: '60%' }}>
          <OrdersList />
        </div>
      </div>

      <footer style={{ textAlign: 'center', marginTop: '10px', fontSize: '10px' }}>
      </footer>
    </div>
  );
};

export default App;
