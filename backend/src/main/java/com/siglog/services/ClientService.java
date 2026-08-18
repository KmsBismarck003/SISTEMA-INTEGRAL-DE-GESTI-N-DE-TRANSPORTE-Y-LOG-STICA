package com.siglog.services;

import com.siglog.domain.Client;
import com.siglog.exception.ResourceNotFoundException;
import com.siglog.repositories.ClientRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ClientService {

    private final ClientRepository clientRepository;

    public List<Client> getAllActiveClients() {
        log.info("Obteniendo todos los clientes activos");
        return clientRepository.findAll().stream()
                .filter(Client::isActive)
                .collect(Collectors.toList());
    }

    public Optional<Client> getClientById(String id) {
        log.info("Buscando cliente por ID: {}", id);
        return clientRepository.findById(id)
                .filter(Client::isActive);
    }

    public Client createClient(Client client) {
        log.info("Registrando nuevo cliente: {}", client.getName());
        if (clientRepository.existsByDocumentId(client.getDocumentId())) {
            throw new IllegalArgumentException("Ya existe un cliente con el documento ID: " + client.getDocumentId());
        }
        client.setActive(true);
        client.setCreatedAt(Instant.now());
        return clientRepository.save(client);
    }

    public Client updateClient(String id, Client clientDetails) {
        log.info("Actualizando datos del cliente con ID: {}", id);
        Client client = clientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cliente no encontrado con ID: " + id));

        client.setName(clientDetails.getName());
        client.setContactName(clientDetails.getContactName());
        client.setEmail(clientDetails.getEmail());
        client.setPhone(clientDetails.getPhone());
        client.setAddress(clientDetails.getAddress());
        
        return clientRepository.save(client);
    }

    public void deleteClientLogically(String id) {
        log.info("Desactivando (borrado lógico) cliente con ID: {}", id);
        Client client = clientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cliente no encontrado con ID: " + id));
        client.setActive(false);
        clientRepository.save(client);
    }
}
