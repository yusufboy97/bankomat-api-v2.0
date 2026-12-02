package org.example.bankomat_api;

import org.example.bankomat_api.repository.ClientJsonFile;
import org.example.bankomat_api.repository.ClientRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DataLoader implements CommandLineRunner {

    private final ClientRepository bazaRepo;
    private final ClientJsonFile jsonFile;

    public DataLoader(ClientRepository bazaRepo, ClientJsonFile jsonFile) {
        this.bazaRepo = bazaRepo;
        this.jsonFile = jsonFile;
    }

    @Override
    public void run(String... args) {
        if (bazaRepo.count() > 0) {
            System.out.println("Bazada allaqachon " + bazaRepo.count() + " ta mijoz bor");
            return;                                   // ikkinchi marta ko'chirmaymiz
        }
        bazaRepo.saveAll(jsonFile.hammasi());         // JSON → baza
        System.out.println("Bazaga " + bazaRepo.count() + " ta mijoz ko'chirildi");
    }
}