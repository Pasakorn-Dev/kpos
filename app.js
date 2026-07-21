require('dotenv').config();

const { createApp } = require('./config/appFactory');

const { app } = createApp();
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log('-------------------------------------------');
    console.log(`🚀 Myproject_nodejs start at PORT: ${PORT}`);
    console.log(`🌐 Base URL is set to: "${require('./config/baseUrl')}"`);
    console.log('-------------------------------------------');
});

