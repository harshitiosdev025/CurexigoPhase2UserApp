const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();
const { seedCatalogData } = require('./seed/catalogSeed');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});
app.set('io', io);

app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/curexigo')
  .then(async () => {
    console.log('MongoDB Connected');
    await seedCatalogData();
    console.log('Catalog seed ready');
  })
  .catch(err => console.log(err));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/catalog', require('./routes/catalog'));
app.use('/api/users', require('./routes/users'));
app.use('/api/orders', require('./routes/orders'));

// Basic Route
app.get('/', (req, res) => {
  res.send('Curexigo Server is Running');
});

// Socket.io Connection
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('rider:join', (payload = {}) => {
    const riderId = String(payload.riderId || '').trim();
    socket.join('riders');
    if (riderId) {
      socket.join(`rider:${riderId}`);
    }
    socket.emit('rider:joined', { riderId });
  });

  socket.on('user:watch-order', (payload = {}) => {
    const orderId = String(payload.orderId || '').trim();
    if (!orderId) {
      return;
    }
    socket.join(`order:${orderId}`);
    socket.emit('order:watching', { orderId });
  });

  socket.on('rider:watch-order', (payload = {}) => {
    const orderId = String(payload.orderId || '').trim();
    if (!orderId) {
      return;
    }
    socket.join(`order:${orderId}`);
    socket.emit('order:watching', { orderId });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5001;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
