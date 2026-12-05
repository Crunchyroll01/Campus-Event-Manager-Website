const express = require('express');
const sql = require('mssql');
const cors = require('cors');
const app = express();
app.use(express.json());
app.use(cors());
const dbConfig = {
  user: 'sa',
  password: 'CodyServerPass',
  server: 'localhost',
  database: 'CodysWebsite',
  options: { encrypt: false, trustServerCertificate: true }
};
app.post('/api/events', async (req, res) => {
  try {
    const { eventName, hostName, eventDate, eventTime, eventLocation, eventDescription } = req.body;
    let formattedTime = eventTime;
    if (eventTime) {
      const parts = eventTime.split(':');
      const hour = parts[0].padStart(2, '0');
      const minute = (parts[1] || '00').slice(0, 2).padStart(2, '0');
      formattedTime = `${hour}:${minute}:00`;
    }
    const pool = await sql.connect(dbConfig);
    await pool.request()
      .input('EventName', eventName)
      .input('HostName', hostName)
      .input('EventDate', eventDate)
      .input('EventTime', formattedTime)
      .input('EventLocation', eventLocation)
      .input('EventDescription', eventDescription)
      .query(`
        INSERT INTO Events (EventName, HostName, EventDate, EventTime, EventLocation, EventDescription)
        VALUES (@EventName, @HostName, @EventDate, CAST(@EventTime AS TIME), @EventLocation, @EventDescription)
      `);

    res.json({ message: 'Event saved!' });
  } catch (err) {
    console.error('Database error:', err.message);
    res.status(500).json({ error: err.message });
  }
});
app.get('/api/events', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query(`
      SELECT 
        e.*, 
        (e.MaxCapacity - (SELECT COUNT(*) FROM EventRegistrations r WHERE r.EventId = e.ID)) AS SpotsAvailable
      FROM Events e
      ORDER BY e.EventDate ASC, e.EventTime ASC
    `);

    res.json(result.recordset);
  } catch (err) {
    console.error('Database error:', err.message);
    res.status(500).json({ error: 'Failed to retrieve events from database.' });
  }
});
app.post('/api/register', async (req, res) => {
  console.log('Register received:', req.body);
  try {
    const rawEventId = req.body.eventId || req.body.EventId || req.body.ID || req.body.id;
    const userName = req.body.userName || req.body.UserName;
    const userEmail = req.body.userEmail || req.body.UserEmail;

    if (!rawEventId) {
      return res.status(400).json({ error: `Missing event ID. Received keys: ${Object.keys(req.body).join(', ')}` });
    }
    const pool = await sql.connect(dbConfig);
    await pool.request()
      .input('EventId', Number(rawEventId))
      .input('UserName', userName)
      .input('UserEmail', userEmail)
      .execute('RegisterForEvent');
    res.json({ message: 'Registered for this event!' });
  } catch (err) {
    console.error('Database error:', err.message);
    res.status(400).json({ error: err.message });
  }
});
app.listen(3000, () => {
  console.log('Server is running on http://localhost:3000');
});
