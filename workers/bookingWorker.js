const {Worker}=require("bullmq")
const {pool,redis}=require("../connectdb")

const{ rideReminderJob,
  ridePenaltyJob,
  rideAutoExtendJob,rideStartReminderJob}=require("../jobs/rideJobs")
  const {dailySettlementJob}=require("../jobs/finacial")
  console.log("🚀 Worker started...");
  const worker = new Worker(
  "bookingqueue",
  async (job) => {
    console.log("Running job:", job.name);

    const { bookingId } = job.data;

    switch (job.name) {
      case "ride-reminder":
            const { bookingId, expoToken } = job.data;
        return rideReminderJob({bookingId,expoToken});

      case "ride-penalty":
            {const { bookingId, expoToken,seater } = job.data;
        return ridePenaltyJob({bookingId,expoToken,seater});}

      case "ride-auto-extend":
            const { bookingId, expoToken } = job.data;
        return rideAutoExtendJob({bookingId,expoToken});

      case "daily-settlement":
        return dailySettlementJob();
      case "ride-start-reminder":{
        const { bookingId, expoToken } = job.data;
        return rideStartReminderJob({bookingId,expoToken});
 }
      default:
        console.log("Unknown job");
    }
  },
  { connection:{host: "127.0.0.1",
      port: 6379}}
);
worker.on("completed", job => {
  console.log(`✅ Job completed: ${job.name}`);
});

worker.on("failed", (job, err) => {
  console.log(`❌ Job failed: ${job?.name}`, err.message);
});

worker.on("error", err => {
  console.log("🚨 Worker error:", err.message);
});