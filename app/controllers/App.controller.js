function health(req, res) {
  res.json({ status: 'ok', service: 'appointment-call-socket-server' });
}

module.exports = { health };
