// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "hardhat/console.sol";

/**
 * @title SongRegistry
 * @dev Contract ini bertanggung jawab untuk mendaftarkan lagu dan data royaltinya, serta menangani pembayaran royalti.
 */
contract SongRegistry {

    struct RoyaltyInfo {
        address payee;
        uint256 share; // Basis 100 (persentase)
    }

    struct Song {
        uint id;
        string title;
        address artist;
        uint createdAt;
        RoyaltyInfo[] royaltyReceivers;
    }

    mapping(uint => Song) public songs;
    uint public songCount;

    // Saldo yang dapat ditarik oleh tiap address penerima royalti
    mapping(address => uint256) public pendingWithdrawals;

    event SongRegistered(uint indexed id, string title, address indexed artist);
    event RoyaltyPaid(uint indexed songId, uint256 amount);
    event Withdrawal(address indexed payee, uint256 amount);

    function registerSong(
        string memory _title,
        RoyaltyInfo[] memory _royaltyReceivers
    ) public {
        require(bytes(_title).length > 0, "Title cannot be empty");
        require(_royaltyReceivers.length > 0, "Royalty receivers cannot be empty");

        uint256 totalShares = 0;
        for (uint i = 0; i < _royaltyReceivers.length; i++) {
            require(_royaltyReceivers[i].payee != address(0), "Invalid payee address");
            require(_royaltyReceivers[i].share > 0, "Share must be greater than 0");
            totalShares += _royaltyReceivers[i].share;
        }
        require(totalShares == 100, "Total shares must be equal to 100");

        songCount++;
        Song storage newSong = songs[songCount];
        newSong.id = songCount;
        newSong.title = _title;
        newSong.artist = msg.sender;
        newSong.createdAt = block.timestamp;
        
        for (uint i = 0; i < _royaltyReceivers.length; i++) {
            newSong.royaltyReceivers.push(_royaltyReceivers[i]);
        }

        emit SongRegistered(songCount, _title, msg.sender);
    }

    function getRoyaltyReceivers(uint _songId) public view returns (RoyaltyInfo[] memory) {
        return songs[_songId].royaltyReceivers;
    }

    /**
     * Fungsi untuk membayar royalti sebuah lagu.
     * Ether yang terkirim akan didistribusikan ke penerima berdasarkan share-nya.
     */
    function payRoyalty(uint _songId) public payable {
        require(msg.value > 0, "Payment must be greater than 0");
        Song storage song = songs[_songId];
        require(song.id != 0, "Song does not exist");

        uint256 totalAmount = msg.value;

        for (uint i = 0; i < song.royaltyReceivers.length; i++) {
            RoyaltyInfo memory receiver = song.royaltyReceivers[i];
            uint256 payment = (totalAmount * receiver.share) / 100;
            pendingWithdrawals[receiver.payee] += payment;
        }

        emit RoyaltyPaid(_songId, totalAmount);
    }

    /**
     * Fungsi agar penerima royalti bisa menarik dana yang sudah terkumpul.
     */
    function withdraw() public {
        uint amount = pendingWithdrawals[msg.sender];
        require(amount > 0, "No funds to withdraw");

        pendingWithdrawals[msg.sender] = 0;

        (bool sent, ) = msg.sender.call{value: amount}("");
        require(sent, "Failed to send Ether");

        emit Withdrawal(msg.sender, amount);
    }
}
