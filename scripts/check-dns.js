import dns from 'node:dns/promises';
// Experimento: muda o DNS usado por este módulo neste processo; não altera o DNS do Windows.
dns.setServers(['1.1.1.1','8.8.8.8']);