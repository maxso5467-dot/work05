const mongoose = require('mongoose');
const dns = require('dns');

// DNS 服务器：优先使用 DNS_SERVERS 环境变量（逗号分隔），否则使用默认值
const dnsServers = process.env.DNS_SERVERS
  ? process.env.DNS_SERVERS.split(',').map((s) => s.trim()).filter(Boolean)
  : ['223.5.5.5', '1.1.1.1'];

if (dnsServers.length > 0) {
  dns.setServers(dnsServers);
  console.log(`🌐 DNS 服务器: ${dnsServers.join(', ')}`);
}

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ MongoDB 已连接: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB 连接失败: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
