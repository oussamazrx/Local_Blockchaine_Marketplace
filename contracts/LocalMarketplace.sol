// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;


contract LocalMarketplace{
    struct Item {
        uint256 id;
        address seller;
        string title;
        string description;
        uint256 price;
        bool isActive;
    }

    uint256 private _itemIds;
    mapping(uint256 => Item) public items;
    
    event ItemListed(uint256 indexed itemId, address indexed seller, string title, uint256 price);
    event ItemSold(uint256 indexed itemId, address indexed seller, address indexed buyer, uint256 price);
    event ItemDeactivated(uint256 indexed itemId);

    constructor() {
        _itemIds = 0;
    }

    function listItem(string memory title, string memory description, uint256 price) 
        external  
        returns (uint256)
    {
        require(price > 0, "Price must be greater than zero");
        require(bytes(title).length > 0, "Title cannot be empty");

        _itemIds++;
        
        items[_itemIds] = Item({
            id: _itemIds,
            seller: msg.sender,
            title: title,
            description: description,
            price: price,
            isActive: true
        });

        emit ItemListed(_itemIds, msg.sender, title, price);
        return _itemIds;
    }

    // Add ID validation
function purchaseItem(uint256 itemId) 
    external
    payable 
{
    require(itemId > 0 && itemId <= itemCount, "Invalid item ID");
    
    Item storage item = items[itemId];
    require(item.seller != address(0), "Item does not exist");
    require(item.isActive, "Item is not active");
    require(msg.sender != item.seller, "Sellers cannot buy their own items");
    require(msg.value == item.price, "Incorrect payment amount");

    // Update state before transfer to prevent reentrancy
    item.isActive = false;
    
    // Transfer payment to seller
    (bool success, ) = item.seller.call{value: msg.value}("");
    require(success, "Transfer to seller failed");

    // Emit event with more details
    emit ItemSold(
        itemId,
        item.seller,
        msg.sender,
        item.price
    );
}

// Add helper function to check item existence
function itemExists(uint256 itemId) public view returns (bool) {
    return itemId > 0 && itemId <= itemCount && items[itemId].seller != address(0);
}

    function deactivateItem(uint256 itemId) external {
        Item storage item = items[itemId];
        require(msg.sender == item.seller, "Only seller can deactivate");
        require(item.isActive, "Item is already inactive");

        item.isActive = false;
        emit ItemDeactivated(itemId);
    }

    function getItem(uint256 itemId) external view returns (Item memory) {
        require(itemId > 0 && itemId <= _itemIds, "Invalid item ID");
        return items[itemId];
    }

    function getAllItems() external view returns (Item[] memory) {
        Item[] memory allItems = new Item[](_itemIds);
        uint256 counter = 0;
        
        for (uint256 i = 1; i <= _itemIds; i++) {
            allItems[counter] = items[i];
            counter++;
        }
        
        return allItems;
    }

    function getActiveItems() external view returns (Item[] memory) {
        uint256 activeCount = getActiveItemCount();
        Item[] memory activeItems = new Item[](activeCount);
        uint256 counter = 0;
        
        for (uint256 i = 1; i <= _itemIds; i++) {
            if (items[i].isActive) {
                activeItems[counter] = items[i];
                counter++;
            }
        }
        
        return activeItems;
    }

    function getActiveItemCount() public view returns (uint256) {
        uint256 count = 0;
        for (uint256 i = 1; i <= _itemIds; i++) {
            if (items[i].isActive) {
                count++;
            }
        }
        return count;
    }

    function getTotalItemCount() external view returns (uint256) {
        return _itemIds;
    }
}