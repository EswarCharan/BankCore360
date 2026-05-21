package org.cts.authservice.modules.exception;

public class ResourceNotFoundException extends RuntimeException{
    public ResourceNotFoundException(String message) {
        super(message);
    }
    public ResourceNotFoundException(String resourceName,String fieldName,Object fieldValue) {
        super(String.format("%s is not found with %s: '%s'",resourceName,fieldName,fieldValue));
    }
}
