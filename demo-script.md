# Maya demo script

## Path A — successful promise to pay

1. Start the server and expose it with ngrok as described in `README.md`.
2. Place an outbound test call to the demo customer, Rahul Sharma.
3. Say: “Yes, Rahul Sharma. My PIN is 4827.” When asked for the last four phone digits, say “4827.”
4. Maya should now disclose a personal loan, ₹8,499 overdue, 12 days past due. Say: “I can pay ₹8,499 on 25 August 2026.”
5. Confirm SMS or WhatsApp when offered. Maya should call `log_promise_to_pay`, then `send_payment_link`, and finish with disposition `promise_to_pay`.
6. Open `http://localhost:3000/admin/logs` to show the PTP, payment-link event, and disposition.

## Path B — wrong-person / privacy edge case

1. Start a fresh call and say: “I’m not Rahul Sharma.” Do not volunteer any account information.
2. If Maya asks for verification, provide an incorrect PIN twice (or say you cannot verify).
3. Maya must apologize, disclose no debt information, record `wrong_person`, and end. The account-details endpoint must reject any attempted pre-verification call.

After either call, open the call in the Vapi dashboard and use its recording/transcript view to download or share the recording for submission. Exact dashboard labels can vary by Vapi release.
