package org.example.bankomat_api.repository;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.reflect.TypeToken;
import org.example.bankomat_api.model.Client;
import org.springframework.stereotype.Component;
import org.springframework.stereotype.Repository;

import java.io.File;
import java.io.FileReader;
import java.io.FileWriter;
import java.lang.reflect.Type;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Component
public class ClientJsonFile {
    private static final String FAYL = "Clients_Info.json";
    private final Gson gson = new GsonBuilder().setPrettyPrinting().disableHtmlEscaping().create();
    private final List<Client> clients = new ArrayList<>();

    public ClientJsonFile() {
        File fayl = new File(FAYL);
        if (!fayl.exists()) {
            System.out.println("Fayl topilmadi, ro'yxat bo'sh");
            return;
        }
        try (FileReader reader = new FileReader(FAYL)) {
            Type royxatTuri = new TypeToken<List<Client>>(){}.getType();
            List<Client> oqilgan = gson.fromJson(reader, royxatTuri);
            if (oqilgan != null) {
                clients.addAll(oqilgan);
            }
            System.out.println("Fayldan " + clients.size() + " ta mijoz yuklandi");
        } catch (Exception e) {
            System.out.println("Faylni o'qishda xato: " + e.getMessage());
        }
    }

    public Optional<Client> kartaBoyichaTop(String karta) {
        for (Client c : clients) {
            if (c.getCardNumber().equals(karta)) {
                return Optional.of(c);
            }
        }
        return Optional.empty();
    }

    public List<Client> hammasi() {
        return clients;
    }

    public void saqlash() {
        try (FileWriter writer = new FileWriter(FAYL)) {
            writer.write(gson.toJson(clients));
        } catch (Exception e) {
            System.out.println("Faylga yozishda xato: " + e.getMessage());
        }
    }
}