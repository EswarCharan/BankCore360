package org.cts.customerservice.dto;


import lombok.*;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class CustomerNotificationResponse {

    private Long customerId;
    private String name;
    private String email;

}
