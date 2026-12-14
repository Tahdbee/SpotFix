import { describe, expect, it } from "vitest";
import {
  failedLoginAttemptLimit,
  formatLoginLockoutDuration,
  getLoginFailureState,
  initialLoginLockoutSeconds,
  maximumLoginLockoutSeconds,
} from "./login-lockout";

describe("login lockout policy", () => {
  it("does not lock on the first five failures and starts at 30 seconds on the sixth", () => {
    for (
      let failedAttempts = 0;
      failedAttempts < failedLoginAttemptLimit - 1;
      failedAttempts += 1
    ) {
      expect(getLoginFailureState(failedAttempts)).toEqual({
        failedLoginAttempts: failedAttempts + 1,
        lockoutSeconds: null,
      });
    }

    expect(getLoginFailureState(5)).toEqual({
      failedLoginAttempts: 6,
      lockoutSeconds: initialLoginLockoutSeconds,
    });
  });

  it("doubles each later lockout and caps the duration at 15 minutes", () => {
    expect(getLoginFailureState(6).lockoutSeconds).toBe(60);
    expect(getLoginFailureState(7).lockoutSeconds).toBe(120);
    expect(getLoginFailureState(8).lockoutSeconds).toBe(240);
    expect(getLoginFailureState(9).lockoutSeconds).toBe(480);
    expect(getLoginFailureState(10).lockoutSeconds).toBe(
      maximumLoginLockoutSeconds,
    );
    expect(getLoginFailureState(11)).toEqual({
      failedLoginAttempts: 11,
      lockoutSeconds: maximumLoginLockoutSeconds,
    });
  });

  it("formats lockout durations clearly", () => {
    expect(formatLoginLockoutDuration(30)).toBe("30 seconds");
    expect(formatLoginLockoutDuration(60)).toBe("1 minute");
    expect(formatLoginLockoutDuration(61)).toBe("1 minute 1 second");
    expect(formatLoginLockoutDuration(900)).toBe("15 minutes");
  });
});
