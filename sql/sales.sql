CREATE TABLE `sales` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `sales_date` datetime NOT NULL,
  `products` longtext NOT NULL,
  `remarks` text NOT NULL,
  `location` longtext NOT NULL,
   PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=latin1;
