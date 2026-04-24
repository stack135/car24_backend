const minio=require("minio")
const minioClient=new minio.Client({
endPoint:"192.168.29.97",
port: 9000,
  useSSL: false,
  accessKey: "minioadmin",
  secretKey: "minioadmin123"
})
module.exports = minioClient;

// const minio = require("minio");

// const minioClient = new minio.Client({
//   endPoint: "35c7-2409-40f0-30a1-a712-ed14-1ca7-856-5452.ngrok-free.app", 
//   port: 443,                           
//   useSSL: true,
//   accessKey: "minioadmin",
//   secretKey: "minioadmin123"
// });

// module.exports = minioClient;