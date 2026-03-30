const { getPool } = require('../../database/init.js');

async function getAvailableSlots({ hakeem_id, date, mode }) {
  const pool = getPool();
  if (!pool) throw new Error('Database not initialized');

  let query = `
    SELECT a.*,
           COALESCE(a.capacity - booked.count, a.capacity) AS remaining
    FROM appointments a
    LEFT JOIN (
      SELECT slot_id, COUNT(*) AS count
      FROM patient_appointments
      WHERE status != 'cancelled'
      GROUP BY slot_id
    ) booked ON booked.slot_id = a.id
    WHERE a.status = 'active'
  `;

  const params = [];
  if (hakeem_id) { params.push(hakeem_id); query += ` AND a.hakeem_id = $${params.length}`; }
  if (date) { params.push(date); query += ` AND a.date = $${params.length}`; }
  if (mode) { params.push(mode); query += ` AND a.mode = $${params.length}`; }

  query += ' ORDER BY a.date, a.start_time';

  const { rows } = await pool.query(query, params);
  return rows.map(r => ({
    id: r.id,
    date: r.date.toISOString().split('T')[0],
    start_time: r.start_time,
    end_time: r.end_time,
    mode: r.mode,
    status: r.status,
    capacity: r.capacity,
    max_bookings: r.max_bookings,
    fee: r.fee,
    remaining: parseInt(r.remaining, 10)
  }));
}

async function bookAppointment({ patient_id, slot_id, payment_method, notes, medical_report }) {
  const pool = getPool();
  if (!pool) throw new Error('Database not initialized');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // ✅ Get slot
    const slotRes = await client.query(
      `SELECT * FROM appointments WHERE id = $1 AND status='active'`,
      [slot_id]
    );

    if (!slotRes.rows[0]) throw { status: 400, message: 'Invalid slot' };
    const slot = slotRes.rows[0];

    // ✅ Count current bookings
    const bookedRes = await client.query(
      `SELECT COUNT(*) AS count FROM patient_appointments WHERE slot_id=$1 AND status!='cancelled'`,
      [slot_id]
    );
    const remaining = slot.capacity - parseInt(bookedRes.rows[0].count, 10);
    if (remaining <= 0) throw { status: 400, message: 'Slot not available' };

    // Insert booking
    const insertRes = await client.query(
      `INSERT INTO patient_appointments
        (patient_id, slot_id, mode, status, payment_method, payment_status, amount, notes, medical_report)
       VALUES ($1, $2, $3, 'pending_payment', $4, 'unpaid', $5, $6, $7)
       RETURNING *`,
      [patient_id, slot_id, slot.mode, payment_method, slot.fee, notes, medical_report]
    );

    await client.query('COMMIT');

    const booking = insertRes.rows[0];

    return {
      id: booking.id,
      slot: {
        id: slot.id,
        date: slot.date.toISOString().split('T')[0],
        start_time: slot.start_time,
        end_time: slot.end_time,
        mode: slot.mode,
        status: slot.status,
        capacity: slot.capacity,
        max_bookings: slot.max_bookings,
        fee: slot.fee,
        remaining: remaining - 1,
      },
      mode: booking.mode,
      status: booking.status,
      payment_method: booking.payment_method,
      payment_status: booking.payment_status,
      amount: booking.amount,
      notes: booking.notes,
      created_at: booking.created_at,
    };

  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { getAvailableSlots, bookAppointment };