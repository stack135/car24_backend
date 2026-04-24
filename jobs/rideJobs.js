const {pool}=require("../connectdb")
const sendNotification = require("../expoNotification")
const rideReminderJob = async ({ bookingId, expoToken }) => {
  try{
 if (!expoToken) {
      console.log("No expo token found");
      return;
    }
     const title = "Ride ends in 3 Hours 🚗";
    const body =
      "Your Ride ends soon soon. Tap to view booking details.";

    const data = {
      url: `/(customer)/booking/${bookingId}`,
      bookingId
    };
    await sendNotification(expoToken, title, body, data);
   console.log("✅ Start reminder sent:", bookingId);
  }catch(e){
    console.log("❌ rideStartReminderJob failed:", error.message);
    throw error;
  }

};
const ridePenaltyJob = async ({ bookingId, expoToken,seater }) => {
    
  console.log("Penalty job for booking:", { bookingId, expoToken,seater });
  const client = await pool.connect();
  try{
await client.query("BEGIN");
const bookingRes = await client.query(
      `
      SELECT
        id,
        "dropoffDate",
        ride_end_time,
        penalty_amount,
        remaining_amount
      FROM bookings
      WHERE id = $1
      FOR UPDATE
      `,
      [bookingId]
    );
   if (bookingRes.rows.length === 0) {
      throw new Error("Booking not found");
    }
    const booking = bookingRes.rows[0];
     if (booking.ride_end_time) {
      console.log("Vehicle already returned");
      await client.query("ROLLBACK");
      return;
    } 
    const now = new Date();
    const dropoff = new Date(booking.dropoffDate);

    const lateMinutes = Math.floor(
      (now - dropoff) / (1000 * 60)
    );

    // Grace period 15 mins
    // if (lateMinutes <= 15) {
    //   console.log("Within grace period");
    //   await client.query("ROLLBACK");
    //   return;
    // }
const lateHours = Math.ceil((lateMinutes - 15) / 60);
let penalty = 0;

   
    if (lateHours <= 3) {
      penalty =
        lateHours *
        (Number(seater) === 7 ? 200 : 150);
    }else{
       await client.query("ROLLBACK");
      return;
    }

    await client.query(
      `
      UPDATE bookings
      SET
        penalty_amount = COALESCE(penalty_amount,0) + $1,
        remaining_amount = COALESCE(remaining_amount,0) + $1,
        "updatedAt" = NOW()
      WHERE id = $2
      `,
      [penalty, bookingId]
    );

    await client.query("COMMIT");

    console.log("Penalty applied:", penalty);

    if (expoToken) {
      await sendNotification(
        expoToken,
        "Late Return Charge Applied ⏰",
        `₹${penalty} penalty added to your booking.`,
        {
          bookingId,
          url: `/(customer)/booking/${bookingId}`
        }
      );
    }
  } catch (error) {
    await client.query("ROLLBACK");
    console.log("Penalty job failed:", error.message);
    throw error;

  } finally {
    client.release();
  }

};
const rideAutoExtendJob = async ({ bookingId, expoToken }) => {
  console.log("Auto extend job for booking:", bookingId);
   const client = await pool.connect();
   try{
 await client.query("BEGIN");
 const bookingRes = await client.query(
      `
      SELECT
        id,
        ride_end_time,
        "dropoffDate",
        remaining_amount,
        extension_amount,
        extended_hours
      FROM bookings
      WHERE id = $1
      FOR UPDATE
      `,
      [bookingId]
    );
    if (bookingRes.rows.length === 0) {
      throw new Error("Booking not found");
    }

    const booking = bookingRes.rows[0];
    if (booking.ride_end_time) {
      console.log("Vehicle already returned");
      await client.query("ROLLBACK");
      return;
    }

    const extensionHours = 6;
    const extensionCharge = 300;
    await client.query(
      `
      UPDATE bookings
      SET
        extended_hours   = COALESCE(extended_hours,0) + $1,
        extension_amount = COALESCE(extension_amount,0) + $2,
        remaining_amount = COALESCE(remaining_amount,0) + $2,
        "dropoffDate"    = "dropoffDate" + ($1 || ' hours')::interval,
        "updatedAt"      = NOW()
      WHERE id = $3
      `,
      [extensionHours, extensionCharge, bookingId]
    );

    await client.query("COMMIT");

    console.log("6 hour extension applied:", bookingId);

  
    if (expoToken) {
      await sendNotification(
        expoToken,
        "Booking Auto Extended ⏰",
        "Your booking has been extended by 6 hours. ₹300 added.",
        {
          bookingId,
          url: `/(customer)/booking/${bookingId}`
        }
      );
    }

   }catch (error) {
    await client.query("ROLLBACK");
    console.log("Penalty job failed:", error.message);
    throw error;

  } finally {
    client.release();
  }
};
const   rideStartReminderJob = async ({ bookingId, expoToken }) => {

  try{
  console.log("Auto remainder job for booking:", bookingId);
   if (!expoToken) {
      console.log("No expo token found");
      return;
    }
    console.log("Auto remainder job for booking:", expoToken);
      const title = "Ride Starts in 3 Hours 🚗";
    const body =
      "Your booking starts soon. Tap to view booking details.";

    const data = {
      url: `/(customer)/booking/${bookingId}`,
      bookingId
    };
await sendNotification(expoToken, title, body, data);
   console.log("✅ Start reminder sent:", bookingId);
  }catch(e){
    console.log("❌ rideStartReminderJob failed:", error.message);
    throw error;
  }
};
module.exports = {
  rideReminderJob,
  ridePenaltyJob,
  rideAutoExtendJob,
    rideStartReminderJob
};