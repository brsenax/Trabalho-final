DROP DATABASE IF EXISTS central_chamados;

CREATE DATABASE central_chamados;
USE central_chamados;


CREATE TABLE Setor (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL
);

CREATE TABLE Usuario (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_setor INT,
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL ,
  senha VARCHAR(255) NOT NULL,
  telefone VARCHAR(20),
  FOREIGN KEY (id_setor) REFERENCES Setor(id)
);

CREATE TABLE Adm (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_setor INT,
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  senha VARCHAR(255) NOT NULL,
  telefone VARCHAR(20),
  FOREIGN KEY (id_setor) REFERENCES Setor(id)
);

CREATE TABLE Equipamento (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  id_setor INT,
  FOREIGN KEY (id_setor) REFERENCES Setor(id)
);

CREATE TABLE Categoria (
  id INT PRIMARY KEY,
  nome VARCHAR(80) NOT NULL
);

CREATE TABLE Tecnico (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cpf VARCHAR(11) NOT NULL UNIQUE,
  nome VARCHAR(80) NOT NULL,
  telefone VARCHAR(20)
);

-- Relacionamento N:N entre Tecnico e Categoria

CREATE TABLE Habilitacao (
  id_tecnico INT,
  id_categoria INT,
  PRIMARY KEY (id_tecnico, id_categoria),
  FOREIGN KEY (id_tecnico) REFERENCES Tecnico(id),
  FOREIGN KEY (id_categoria) REFERENCES Categoria(id)
);

CREATE TABLE Chamado (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NOT NULL,
  id_setor INT NOT NULL,
  id_categoria INT NOT NULL,
  id_equipamento INT,
  id_tecnico INT,
  titulo VARCHAR(120) NOT NULL,
  descricao TEXT NOT NULL,
  prioridade ENUM('BAIXA','MEDIA','ALTA','URGENTE')
    DEFAULT 'MEDIA',
  situacao ENUM('ABERTO','EM_ATENDIMENTO',
    'AGUARDANDO_PECA','CONCLUIDO') DEFAULT 'ABERTO',
  data_abertura DATETIME DEFAULT CURRENT_TIMESTAMP,
  prazo DATETIME NOT NULL,
  data_conclusao DATETIME,

  FOREIGN KEY (id_usuario) REFERENCES Usuario(id),
  FOREIGN KEY (id_setor) REFERENCES Setor(id),
  FOREIGN KEY (id_categoria) REFERENCES Categoria(id),
  FOREIGN KEY (id_equipamento) REFERENCES Equipamento(id),
  FOREIGN KEY (id_tecnico) REFERENCES Tecnico(id)
);

CREATE TABLE Andamento (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_chamado INT NOT NULL,
  id_usuario INT NOT NULL,
  situacao ENUM('ABERTO','EM_ATENDIMENTO',
    'AGUARDANDO_PECA','CONCLUIDO') NOT NULL,
  comentario TEXT NOT NULL,
  data_registro DATETIME DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (id_chamado) REFERENCES Chamado(id),
  FOREIGN KEY (id_usuario) REFERENCES Usuario(id)
);


INSERT INTO Setor (nome) VALUES
('Administrativo'),
('Informatica'),
('Biblioteca');

INSERT INTO Usuario
(id_setor,nome,email,senha,telefone) VALUES
(1,'Administrador','admin@teste.com','senha_demo','82999990000'),
(2,'Joao','joao@teste.com','senha_demo','82999990001'),
(2,'Carlos','carlos@teste.com','senha_demo','82999990002');

INSERT INTO Adm
(id_setor,nome,email,senha,telefone) VALUES
(1,'Administrador','adm@teste.com','senha_demo','82999990003');

INSERT INTO Categoria VALUES 
(1, 'Informatica'),
(2, 'Eletrica'),
(3, 'Hidraulica');

INSERT INTO Equipamento (id_setor,nome) VALUES
(2,'Computador'),
(2,'Impressora'),
(1,'cano');

INSERT INTO Tecnico (cpf,nome,telefone) VALUES
('12345678901','Carlos Tecnico','82999990004');

INSERT INTO Habilitacao VALUES
(1,1);

INSERT INTO Chamado
(id_usuario,id_setor,id_categoria,id_equipamento,
 id_tecnico,titulo,descricao,prioridade,prazo)
VALUES
(2,2,1,1,1,
 'Computador nao liga',
 'Equipamento nao inicia.',
 'ALTA',
 DATE_ADD(NOW(), INTERVAL 24 HOUR));

INSERT INTO Andamento
(id_chamado,id_usuario,situacao,comentario)
VALUES
(1,3,'EM_ATENDIMENTO',
 'Tecnico iniciou a verificacao.');



-- EQUIPAMENTO

INSERT INTO Equipamento (id_setor,nome)
VALUES (1,'Notebook');

SELECT * FROM Equipamento;

UPDATE Equipamento
SET nome='Notebook Dell'
WHERE id=3;

-- DELETE FROM Equipamento WHERE id=3;


-- TECNICO

INSERT INTO Tecnico (cpf,nome,telefone)
VALUES ('98765432100','Pedro Tecnico','82999990005');

SELECT id, cpf, nome, telefone
FROM Tecnico;

UPDATE Tecnico
SET nome='Pedro Silva'
WHERE id=2;

-- DELETE FROM Tecnico WHERE id=2;


-- CHAMADO

INSERT INTO Chamado
(id_usuario,id_setor,id_categoria,titulo,descricao,prazo)
VALUES
(2,2,1,'Internet sem funcionar',
 'Sem conexao no setor.',
 DATE_ADD(NOW(), INTERVAL 24 HOUR));

SELECT * FROM Chamado;

UPDATE Chamado
SET prioridade='URGENTE'
WHERE id=2;

-- DELETE FROM Chamado WHERE id=2;


-- Atribuir tecnico somente se tiver habilitacao na categoria.

UPDATE Chamado c
SET c.id_tecnico=1,
    c.situacao='EM_ATENDIMENTO'
WHERE c.id=1
AND EXISTS (
  SELECT 1 FROM Habilitacao h
  WHERE h.id_tecnico=1
  AND h.id_categoria=c.id_categoria
);


-- Registrar andamento e atualizar a situacao.

INSERT INTO Andamento
(id_chamado,id_usuario,situacao,comentario)
VALUES
(1,3,'AGUARDANDO_PECA',
 'Aguardando chegada da peca.');

UPDATE Chamado
SET situacao='AGUARDANDO_PECA'
WHERE id=1;


-- =========================================
-- CONSULTAS
-- =========================================

-- Chamados abertos

SELECT *
FROM Chamado
WHERE situacao='ABERTO';


-- Chamados por setor

SELECT c.id,c.titulo,s.nome AS setor
FROM Chamado c
JOIN Setor s ON s.id=c.id_setor
WHERE s.id=2;


-- Chamados por tecnico

SELECT c.id,c.titulo,t.nome AS tecnico
FROM Chamado c
JOIN Tecnico t ON t.id=c.id_tecnico
WHERE t.id=1;


-- Tecnicos cadastrados

SELECT id,cpf,nome,telefone
FROM Tecnico;


-- Chamados de 2026

SELECT *
FROM Chamado
WHERE data_abertura >= '2026-01-01'
AND data_abertura < '2027-01-01';


-- =========================================
-- RELATORIOS
-- =========================================

-- Tempo medio de atendimento por categoria (em horas)

SELECT cat.nome,
ROUND(
  AVG(
    TIMESTAMPDIFF(
      MINUTE,
      c.data_abertura,
      c.data_conclusao
    )
  ) / 60, 2
) AS media_horas
FROM Categoria cat
JOIN Chamado c ON c.id_categoria=cat.id
WHERE c.situacao='CONCLUIDO'
AND c.data_conclusao IS NOT NULL
GROUP BY cat.id,cat.nome;


-- Equipamentos com mais chamados

SELECT e.nome,COUNT(c.id) AS total_chamados
FROM Equipamento e
LEFT JOIN Chamado c ON c.id_equipamento=e.id
GROUP BY e.id,e.nome
ORDER BY total_chamados DESC;


-- Chamados fora do prazo

SELECT id,titulo,situacao,prazo
FROM Chamado
WHERE situacao<>'CONCLUIDO'
AND prazo<NOW();