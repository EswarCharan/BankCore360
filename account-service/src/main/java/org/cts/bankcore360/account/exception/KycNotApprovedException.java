package org.cts.bankcore360.account.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.FORBIDDEN)
public class KycNotApprovedException extends RuntimeException {
    public KycNotApprovedException() {
        super("Customer KYC is not approved. Please complete KYC verification before opening an account.");
    }
}
