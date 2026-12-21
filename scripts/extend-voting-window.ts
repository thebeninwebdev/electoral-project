// Retained as a fail-closed entry point for old documentation or automation.
// Never connect to MongoDB or alter a completed election.
console.error("The blanket voting-window extension has been retired. Use a new election for live testing, or replay a completed research election. For catalogue metadata maintenance, see npm run catalogue:reconcile.");
process.exitCode = 1;
