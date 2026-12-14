export const failedLoginAttemptLimit = 6;
export const initialLoginLockoutSeconds = 30;
export const maximumLoginLockoutSeconds = 15 * 60;

const maximumFailedLoginAttempts =
  failedLoginAttemptLimit +
  Math.ceil(
    Math.log2(maximumLoginLockoutSeconds / initialLoginLockoutSeconds),
  );

export function getLoginFailureState(failedLoginAttempts: number) {
  const nextFailedLoginAttempts = Math.min(
    failedLoginAttempts + 1,
    maximumFailedLoginAttempts,
  );

  if (nextFailedLoginAttempts < failedLoginAttemptLimit) {
    return {
      failedLoginAttempts: nextFailedLoginAttempts,
      lockoutSeconds: null,
    };
  }

  return {
    failedLoginAttempts: nextFailedLoginAttempts,
    lockoutSeconds: Math.min(
      initialLoginLockoutSeconds *
        2 ** (nextFailedLoginAttempts - failedLoginAttemptLimit),
      maximumLoginLockoutSeconds,
    ),
  };
}

export function formatLoginLockoutDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes === 0) {
    return `${seconds} second${seconds === 1 ? "" : "s"}`;
  }

  const minuteLabel = `${minutes} minute${minutes === 1 ? "" : "s"}`;
  if (remainingSeconds === 0) {
    return minuteLabel;
  }

  const secondsLabel = `${remainingSeconds} second${
    remainingSeconds === 1 ? "" : "s"
  }`;
  return `${minuteLabel} ${secondsLabel}`;
}
