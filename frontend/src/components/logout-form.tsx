type LogoutFormProps = {
  buttonClassName: string;
};

export function LogoutForm({ buttonClassName }: LogoutFormProps) {
  return (
    <form action="/api/auth/logout" method="post">
      <button className={buttonClassName} type="submit">
        Logout
      </button>
    </form>
  );
}
