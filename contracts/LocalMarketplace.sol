// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;


contract LocalMarketplace{
    struct Item {
        uint256 id;
        address payable seller;
        string title;
        string description;
        uint256 price;
        string imageHash;  // IPFS hash of the image
        bool isActive;
        uint256 createdAt;
    }

    uint256 private _itemIds;
    mapping(uint256 => Item) public items;
    
    event ItemListed(
        uint256 indexed itemId, 
        address indexed seller, 
        string title, 
        uint256 price, 
        string imageHash
    );
    event ItemSold(uint256 indexed itemId, address indexed seller, address indexed buyer, uint256 price);
    event ItemDeactivated(uint256 indexed itemId);

    constructor() {
        _itemIds = 0;
    }

    function listItem(
        string memory title, 
        string memory description, 
        uint256 price,
        string memory imageHash
    ) external returns (uint256) {
        require(price > 0, "Price must be greater than zero");
        require(bytes(title).length > 0, "Title cannot be empty");
        require(bytes(imageHash).length > 0, "Image hash cannot be empty");

        _itemIds++;
        
        items[_itemIds] = Item({
            id: _itemIds,
            seller: payable(msg.sender),
            title: title,
            description: description,
            price: price,
            imageHash: imageHash,
            isActive: true,
            createdAt: block.timestamp
        });

        emit ItemListed(_itemIds, msg.sender, title, price, imageHash);
        return _itemIds;
    }

    function purchaseItem(uint256 itemId) 
        external 
        payable 
    {
        Item storage item = items[itemId];
        require(item.isActive, "Item is not active");
        require(msg.sender != item.seller, "Sellers cannot buy their own items");
        require(msg.value == item.price, "Incorrect payment amount");

        item.isActive = false;
        
        (bool success, ) = item.seller.call{value: msg.value}("");
        require(success, "Transfer to seller failed");

        emit ItemSold(itemId, item.seller, msg.sender, item.price);
    }

    function deactivateItem(uint256 itemId) external {
        Item storage item = items[itemId];
        require(msg.sender == item.seller, "Only seller can deactivate");
        require(item.isActive, "Item is already inactive");

        item.isActive = false;
        emit ItemDeactivated(itemId);
    }

    function getItem(uint256 itemId) external view returns (Item memory) {
        return items[itemId];
    }

    function getActiveItems(uint256 offset, uint256 limit) 
        external 
        view 
        returns (Item[] memory) 
    {
        uint256 activeCount = 0;
        for (uint256 i = 1; i <= _itemIds; i++) {
            if (items[i].isActive) {
                activeCount++;
            }
        }

        uint256 returnSize = limit;
        if (offset >= activeCount) {
            returnSize = 0;
        } else if (offset + limit > activeCount) {
            returnSize = activeCount - offset;
        }

        Item[] memory activeItems = new Item[](returnSize);
        uint256 currentIndex = 0;
        uint256 addedCount = 0;

        for (uint256 i = 1; i <= _itemIds && addedCount < returnSize; i++) {
            if (items[i].isActive) {
                if (currentIndex >= offset) {
                    activeItems[addedCount] = items[i];
                    addedCount++;
                }
                currentIndex++;
            }
        }

        return activeItems;
    }
}