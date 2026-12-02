package org.example.bankomat_api.repository;

import org.example.bankomat_api.model.Client;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ClientRepository extends JpaRepository<Client, String> {
    Optional<Client> findByCardNumber(String cardNumber);

}
