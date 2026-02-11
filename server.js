const express = require('express');
const cors = require('cors');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3015;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory database
let invoices = [];
let clients = [];
let settings = {
  company: {
    name: 'Acme Corporation',
    email: 'billing@acme.com',
    phone: '+1 234 567 8900',
    address: '123 Business Ave, Suite 100',
    city: 'New York',
    country: 'USA',
    taxId: 'US-12345678',
    logo: null
  },
  invoice: {
    prefix: 'INV-',
    nextNumber: 1001,
    terms: 'Payment due within 30 days',
    notes: 'Thank you for your business!'
  }
};

const TAX_RATES = [
  { name: 'None', rate: 0 },
  { name: 'VAT 10%', rate: 10 },
  { name: 'VAT 20%', rate: 20 },
  { name: 'Sales Tax 5%', rate: 5 },
  { name: 'Sales Tax 8.25%', rate: 8.25 }
];

// Sample data
const sampleClients = [
  { id: uuidv4(), name: 'Tech Solutions Inc', email: 'billing@techsolutions.com', phone: '+1 555 123 4567', address: '456 Tech Park, San Francisco, CA 94105', taxId: 'US-98765432', createdAt: new Date().toISOString() },
  { id: uuidv4(), name: 'Digital Ventures LLC', email: 'accounts@digitalventures.io', phone: '+1 555 987 6543', address: '789 Innovation Blvd, Austin, TX 78701', taxId: 'US-11122233', createdAt: new Date().toISOString() },
  { id: uuidv4(), name: 'Global Services Co', email: 'finance@globalservices.net', phone: '+1 555 456 7890', address: '321 Enterprise Way, Seattle, WA 98101', taxId: 'US-44455566', createdAt: new Date().toISOString() }
];

const sampleInvoices = [
  {
    id: uuidv4(),
    number: 'INV-1001',
    clientId: sampleClients[0].id,
    clientName: sampleClients[0].name,
    date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    dueDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString(),
    items: [
      { description: 'Web Development Services', quantity: 40, price: 150, tax: 10 },
      { description: 'UI/UX Design', quantity: 20, price: 125, tax: 10 }
    ],
    subtotal: 8750,
    taxTotal: 875,
    total: 9625,
    status: 'sent',
    paidAt: null,
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: uuidv4(),
    number: 'INV-1002',
    clientId: sampleClients[1].id,
    clientName: sampleClients[1].name,
    date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
    items: [
      { description: 'Mobile App Development', quantity: 80, price: 175, tax: 20 },
      { description: 'API Integration', quantity: 15, price: 200, tax: 20 }
    ],
    subtotal: 17000,
    taxTotal: 3400,
    total: 20400,
    status: 'sent',
    paidAt: null,
    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: uuidv4(),
    number: 'INV-1003',
    clientId: sampleClients[2].id,
    clientName: sampleClients[2].name,
    date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    dueDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    items: [
      { description: 'Consulting Services', quantity: 10, price: 250, tax: 0 },
      { description: 'Training Session', quantity: 2, price: 500, tax: 0 }
    ],
    subtotal: 3500,
    taxTotal: 0,
    total: 3500,
    status: 'overdue',
    paidAt: null,
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: uuidv4(),
    number: 'INV-1004',
    clientId: sampleClients[0].id,
    clientName: sampleClients[0].name,
    date: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
    dueDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    items: [
      { description: 'Maintenance Agreement - Q1', quantity: 1, price: 2500, tax: 20 }
    ],
    subtotal: 2500,
    taxTotal: 500,
    total: 3000,
    status: 'paid',
    paidAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString()
  }
];

clients = sampleClients;
invoices = sampleInvoices;
settings.invoice.nextNumber = 1005;

// Dashboard Stats
app.get('/api/dashboard', (req, res) => {
  const now = new Date();
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  
  const monthlyInvoices = invoices.filter(i => new Date(i.date) >= thisMonth);
  const lastMonthInvoices = invoices.filter(i => new Date(i.date) >= lastMonth && new Date(i.date) < thisMonth);
  
  const stats = {
    totalRevenue: invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.total, 0),
    pendingAmount: invoices.filter(i => i.status !== 'paid').reduce((sum, i) => sum + i.total, 0),
    overdueAmount: invoices.filter(i => i.status === 'overdue').reduce((sum, i) => sum + i.total, 0),
    overdueCount: invoices.filter(i => i.status === 'overdue').length,
    totalInvoices: invoices.length,
    paidInvoices: invoices.filter(i => i.status === 'paid').length,
    sentInvoices: invoices.filter(i => i.status === 'sent').length,
    draftInvoices: invoices.filter(i => i.status === 'draft').length,
    monthlyRevenue: monthlyInvoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.total, 0),
    lastMonthRevenue: lastMonthInvoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.total, 0),
    clientCount: clients.length
  };
  
  stats.revenueGrowth = stats.lastMonthRevenue > 0 
    ? ((stats.monthlyRevenue - stats.lastMonthRevenue) / stats.lastMonthRevenue * 100).toFixed(1)
    : 0;
  
  res.json({ success: true, data: { stats, recentInvoices: invoices.slice(0, 5), topClients: clients.slice(0, 3) } });
});

// Invoices
app.get('/api/invoices', (req, res) => {
  const { status, client, startDate, endDate, search } = req.query;
  let result = [...invoices];
  
  if (status) result = result.filter(i => i.status === status);
  if (client) result = result.filter(i => i.clientId === client);
  if (startDate) result = result.filter(i => new Date(i.date) >= new Date(startDate));
  if (endDate) result = result.filter(i => new Date(i.date) <= new Date(endDate));
  if (search) result = result.filter(i => i.number.toLowerCase().includes(search.toLowerCase()) || i.clientName.toLowerCase().includes(search.toLowerCase()));
  
  result.sort((a, b) => new Date(b.date) - new Date(a.date));
  res.json({ success: true, data: result });
});

app.get('/api/invoices/:id', (req, res) => {
  const invoice = invoices.find(i => i.id === req.params.id);
  if (invoice) {
    const client = clients.find(c => c.id === invoice.clientId);
    res.json({ success: true, data: { ...invoice, client } });
  } else {
    res.status(404).json({ success: false, error: 'Invoice not found' });
  }
});

app.post('/api/invoices', (req, res) => {
  const { clientId, items, date, dueDate, notes } = req.body;
  const client = clients.find(c => c.id === clientId);
  
  const invoiceNumber = `${settings.invoice.prefix}${settings.invoice.nextNumber}`;
  
  let subtotal = 0;
  let taxTotal = 0;
  
  const lineItems = items.map(item => {
    const lineTotal = (item.quantity || 1) * (item.price || 0);
    const tax = lineTotal * ((item.tax || 0) / 100);
    subtotal += lineTotal;
    taxTotal += tax;
    return {
      description: item.description,
      quantity: item.quantity || 1,
      unit: item.unit || 'unit',
      price: item.price || 0,
      tax: item.tax || 0,
      total: lineTotal + tax
    };
  });
  
  const invoice = {
    id: uuidv4(),
    number: invoiceNumber,
    clientId,
    clientName: client?.name || 'Unknown Client',
    date: date || new Date().toISOString(),
    dueDate: dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    items: lineItems,
    subtotal: Math.round(subtotal * 100) / 100,
    taxTotal: Math.round(taxTotal * 100) / 100,
    total: Math.round((subtotal + taxTotal) * 100) / 100,
    status: 'draft',
    paidAt: null,
    notes: notes || '',
    createdAt: new Date().toISOString()
  };
  
  invoices.push(invoice);
  settings.invoice.nextNumber++;
  
  res.json({ success: true, data: invoice });
});

app.put('/api/invoices/:id', (req, res) => {
  const index = invoices.findIndex(i => i.id === req.params.id);
  if (index !== -1) {
    invoices[index] = { ...invoices[index], ...req.body, updatedAt: new Date().toISOString() };
    res.json({ success: true, data: invoices[index] });
  } else {
    res.status(404).json({ success: false, error: 'Invoice not found' });
  }
});

app.delete('/api/invoices/:id', (req, res) => {
  const index = invoices.findIndex(i => i.id === req.params.id);
  if (index !== -1) {
    invoices.splice(index, 1);
    res.json({ success: true });
  } else {
    res.status(404).json({ success: false, error: 'Invoice not found' });
  }
});

app.post('/api/invoices/:id/send', (req, res) => {
  const invoice = invoices.find(i => i.id === req.params.id);
  if (invoice) {
    invoice.status = 'sent';
    invoice.sentAt = new Date().toISOString();
    res.json({ success: true, data: invoice });
  } else {
    res.status(404).json({ success: false, error: 'Invoice not found' });
  }
});

app.post('/api/invoices/:id/mark-paid', (req, res) => {
  const invoice = invoices.find(i => i.id === req.params.id);
  if (invoice) {
    invoice.status = 'paid';
    invoice.paidAt = new Date().toISOString();
    res.json({ success: true, data: invoice });
  } else {
    res.status(404).json({ success: false, error: 'Invoice not found' });
  }
});

// Clients
app.get('/api/clients', (req, res) => {
  const clientsWithStats = clients.map(client => {
    const clientInvoices = invoices.filter(i => i.clientId === client.id);
    const totalBilled = clientInvoices.reduce((sum, i) => sum + i.total, 0);
    const paidAmount = clientInvoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.total, 0);
    return {
      ...client,
      invoiceCount: clientInvoices.length,
      totalBilled,
      paidAmount
    };
  });
  res.json({ success: true, data: clientsWithStats });
});

app.get('/api/clients/:id', (req, res) => {
  const client = clients.find(c => c.id === req.params.id);
  if (client) {
    const clientInvoices = invoices.filter(i => i.clientId === client.id);
    res.json({ success: true, data: { ...client, invoices: clientInvoices } });
  } else {
    res.status(404).json({ success: false, error: 'Client not found' });
  }
});

app.post('/api/clients', (req, res) => {
  const client = {
    id: uuidv4(),
    name: req.body.name,
    email: req.body.email,
    phone: req.body.phone || '',
    address: req.body.address || '',
    taxId: req.body.taxId || '',
    createdAt: new Date().toISOString()
  };
  clients.push(client);
  res.json({ success: true, data: client });
});

app.put('/api/clients/:id', (req, res) => {
  const index = clients.findIndex(c => c.id === req.params.id);
  if (index !== -1) {
    clients[index] = { ...clients[index], ...req.body };
    res.json({ success: true, data: clients[index] });
  } else {
    res.status(404).json({ success: false, error: 'Client not found' });
  }
});

app.delete('/api/clients/:id', (req, res) => {
  const index = clients.findIndex(c => c.id === req.params.id);
  if (index !== -1) {
    clients.splice(index, 1);
    res.json({ success: true });
  } else {
    res.status(404).json({ success: false, error: 'Client not found' });
  }
});

// Settings
app.get('/api/settings', (req, res) => {
  res.json({ success: true, data: settings });
});

app.put('/api/settings', (req, res) => {
  settings = { ...settings, ...req.body };
  res.json({ success: true, data: settings });
});

// Tax Rates
app.get('/api/tax-rates', (req, res) => {
  res.json({ success: true, data: TAX_RATES });
});

// Reports
app.get('/api/reports/income', (req, res) => {
  const { startDate, endDate } = req.query;
  let periodInvoices = invoices.filter(i => i.status === 'paid');
  
  if (startDate) periodInvoices = periodInvoices.filter(i => new Date(i.paidAt) >= new Date(startDate));
  if (endDate) periodInvoices = periodInvoices.filter(i => new Date(i.paidAt) <= new Date(endDate));
  
  const incomeData = {};
  periodInvoices.forEach(inv => {
    const month = new Date(inv.paidAt).toLocaleString('en-US', { month: 'short', year: 'numeric' });
    incomeData[month] = (incomeData[month] || 0) + inv.total;
  });
  
  res.json({ 
    success: true, 
    data: {
      totalIncome: periodInvoices.reduce((sum, i) => sum + i.total, 0),
      invoiceCount: periodInvoices.length,
      averageInvoice: periodInvoices.length > 0 ? periodInvoices.reduce((sum, i) => sum + i.total, 0) / periodInvoices.length : 0,
      byMonth: Object.entries(incomeData).map(([month, amount]) => ({ month, amount }))
    }
  });
});

app.get('/api/reports/taxes', (req, res) => {
  const { startDate, endDate } = req.query;
  let periodInvoices = invoices.filter(i => i.status === 'paid');
  
  if (startDate) periodInvoices = periodInvoices.filter(i => new Date(i.paidAt) >= new Date(startDate));
  if (endDate) periodInvoices = periodInvoices.filter(i => new Date(i.paidAt) <= new Date(endDate));
  
  const taxByRate = {};
  periodInvoices.forEach(inv => {
    inv.items.forEach(item => {
      const rate = item.tax;
      taxByRate[rate] = (taxByRate[rate] || 0) + (item.total - (item.quantity * item.price));
    });
  });
  
  res.json({ 
    success: true, 
    data: {
      totalTax: periodInvoices.reduce((sum, i) => sum + i.taxTotal, 0),
      byRate: Object.entries(taxByRate).map(([rate, amount]) => ({ rate: parseFloat(rate), amount: Math.round(amount * 100) / 100 }))
    }
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// Serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 InvoiceFlow server running on port ${PORT}`);
  console.log(`🧾 Modern invoicing for business`);
});
