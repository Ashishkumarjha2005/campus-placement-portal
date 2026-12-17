import React from 'react';

const StatusPill = ({ status }) => (
  <span className={`pill pill-${status}`}>{status}</span>
);

export default StatusPill;
