const body = { room: "101", type: "Medical", description: "Guest needs help", source: "manual" };
fetch("http://localhost:4000/api/incidents", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body)
})
.then(r => r.json())
.then(console.log)
.catch(console.error);
