const mysql = require('mysql2/promise');

(async () => {
  const c = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '1927',
    database: 'lecture_to_a'
  });

  // Drop duplicate invite_code indexes from communities table
  const toDrop = ['communities_invite_code'];
  for (let i = 2; i <= 60; i++) {
    toDrop.push('invite_code_' + i);
  }

  for (const idx of toDrop) {
    try {
      await c.query('ALTER TABLE communities DROP INDEX `' + idx + '`');
      console.log('Dropped', idx);
    } catch (e) {
      console.log('Skip', idx, e.message);
    }
  }

  const [rows] = await c.query('SHOW INDEX FROM communities');
  console.log('\nRemaining indexes on communities:');
  rows.forEach(r => console.log(' ', r.Key_name, r.Column_name, r.Non_unique ? '' : '(UNIQUE)'));

  // Fix users table duplicate email indexes
  for (let i = 2; i <= 30; i++) {
    try {
      await c.query('ALTER TABLE users DROP INDEX `email_' + i + '`');
      console.log('Dropped users email_' + i);
    } catch (e) {}
  }

  // Show final state
  for (const table of ['users', 'communities', 'chat_messages', 'community_members']) {
    try {
      const [tRows] = await c.query('SHOW INDEX FROM `' + table + '`');
      console.log('\nIndexes on ' + table + ':');
      tRows.forEach(r => console.log(' ', r.Key_name, r.Column_name));
    } catch (e) {
      console.log('Table ' + table + ' not found');
    }
  }

  await c.end();
  console.log('\nDone!');
})();
