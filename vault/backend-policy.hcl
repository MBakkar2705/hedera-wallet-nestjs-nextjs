# What the backend may do in Vault: sign with the operator key and read
# its public key. Everything else is denied.
path "transit/sign/hedera-operator" {
  capabilities = ["update"]
}

path "transit/keys/hedera-operator" {
  capabilities = ["read"]
}
