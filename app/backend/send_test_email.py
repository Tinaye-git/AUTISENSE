import sys

from flask_mail import Message

from app import app, email_configuration_issues, mail, safe_email_error, valid_email


def main():
    if len(sys.argv) != 2:
        print("Email test failed: usage is python send_test_email.py you@example.com.")
        return 2

    recipient = sys.argv[1].strip()
    if not valid_email(recipient):
        print("Email test failed: provide a valid recipient email address.")
        return 2

    with app.app_context():
        issues = email_configuration_issues()
        if issues:
            print(
                "Email test failed: email is not configured "
                f"({', '.join(issues)})."
            )
            return 1

        message = Message(
            subject="AutiSense email delivery test",
            recipients=[recipient],
            body="This is a test email from the AutiSense account service.",
        )
        try:
            mail.send(message)
        except Exception as error:
            print(
                f"Email test failed ({type(error).__name__}): "
                f"{safe_email_error(error)}"
            )
            return 1

    print(f"Email test succeeded: sent to {recipient}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
