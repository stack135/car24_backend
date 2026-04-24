const {redis,pool}=require("../connectdb")
const {Queue}=require("bullmq")
const bookingqueue=new Queue("bookingqueue",{ connection:{
    host: "127.0.0.1",
      port: 6379
}})
module.exports=bookingqueue