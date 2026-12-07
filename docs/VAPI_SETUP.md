# Vapi setup

1. Create/configure an assistant in your Vapi dashboard.
2. Add `VITE_VAPI_PUBLIC_KEY` and `VITE_VAPI_ASSISTANT_ID` to `frontend/.env`.
3. Add the Vapi web SDK to the frontend when you are ready to implement the call controls.
4. Configure assistant instructions for a mock placement interview: ask one question at a time, wait for the answer, provide constructive feedback, and avoid claiming to make actual hiring decisions.
5. Never put a Vapi private/server key in frontend code. Use a backend endpoint for privileged operations.

The current UI includes a clear integration placeholder; it does not start calls until you add and test the SDK integration.
